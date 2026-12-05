<?php

declare(strict_types=1);

namespace App\Domains\Delivery\Drivers;

use App\Domains\Delivery\Enums\ShipmentStatus;
use App\Domains\Delivery\Exceptions\DeliveryProviderException;
use App\Domains\Delivery\Models\DeliveryAccount;
use App\Domains\Delivery\Models\Shipment;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

/**
 * Technical API driver for Yalidine-compatible Algerian carriers (Yalidine, Guepex, etc.).
 */
final class YalidineDriver implements DeliveryProviderContract
{
    private const int CONNECT_TIMEOUT_SECONDS = 5;

    private const int TIMEOUT_SECONDS = 15;

    /**
     * @return list<string>
     */
    public function supportedCapabilities(): array
    {
        return [
            'validate_credentials',
            'create_shipment',
            'find_by_reference',
            'batch_tracking',
            'stop_desks',
        ];
    }

    public function validateCredentials(DeliveryAccount $account): bool
    {
        $response = $this->sendGet($account, '/wilayas');

        return $response->successful();
    }

    public function createShipment(DeliveryAccount $account, Shipment $shipment): array
    {
        $order = $shipment->order;
        $payload = [[
            'order_id' => $shipment->idempotency_key,
            'firstname' => $order->customer_name ?? 'Customer',
            'familyname' => '',
            'contact_phone' => $order->customer_phone ?? '',
            'address' => $order->delivery_address ?? '',
            'to_commune_name' => $order->commune_name ?? '',
            'to_wilaya_name' => $order->wilaya_name ?? '',
            'price' => intdiv($shipment->cod_amount_minor, 100),
            'is_stopdesk' => $shipment->delivery_method->value === 'stop_desk',
        ]];

        $response = $this->sendPost($account, '/parcels', $payload);
        $json = $response->json();

        if (! is_array($json)) {
            throw new DeliveryProviderException('Malformed JSON response from Yalidine.', 'server_error');
        }

        $record = is_array($json[$shipment->idempotency_key] ?? null)
            ? $json[$shipment->idempotency_key]
            : (is_array($json[0] ?? null) ? $json[0] : $json);

        $tracking = is_string($record['tracking'] ?? null) ? $record['tracking'] : '';
        if ($tracking === '') {
            throw DeliveryProviderException::validation('Carrier response did not contain a tracking number.');
        }

        return [
            'provider_reference' => is_string($record['import_id'] ?? null) ? $record['import_id'] : $tracking,
            'tracking_number' => $tracking,
            'raw_status' => is_string($record['last_status'] ?? null) ? $record['last_status'] : 'En préparation',
            'raw_payload' => $record,
        ];
    }

    public function findShipmentByReference(DeliveryAccount $account, string $orderReference): ?array
    {
        $response = $this->sendGet($account, '/parcels', ['order_id' => $orderReference]);
        $json = $response->json();
        $rows = is_array($json['data'] ?? null) ? $json['data'] : [];

        if ($rows === [] || ! is_array($rows[0])) {
            return null;
        }

        $record = $rows[0];
        $tracking = is_string($record['tracking'] ?? null) ? $record['tracking'] : '';
        if ($tracking === '') {
            return null;
        }

        return [
            'provider_reference' => is_string($record['import_id'] ?? null) ? $record['import_id'] : $tracking,
            'tracking_number' => $tracking,
            'raw_status' => is_string($record['last_status'] ?? null) ? $record['last_status'] : 'En préparation',
            'raw_payload' => $record,
        ];
    }

    public function fetchTrackingBatch(DeliveryAccount $account, array $trackingNumbers): array
    {
        if ($trackingNumbers === []) {
            return [];
        }

        $response = $this->sendGet($account, '/histories', [
            'tracking' => implode(',', $trackingNumbers),
        ]);

        $json = $response->json();
        $rows = is_array($json['data'] ?? null) ? $json['data'] : [];

        /** @var array<string, list<array{provider_event_id: string|null, raw_status: string, description: string|null, location: string|null, provider_occurred_at: string|null, raw_payload: array<string, mixed>}>> $grouped */
        $grouped = [];

        foreach ($rows as $row) {
            if (! is_array($row)) {
                continue;
            }

            $tracking = is_string($row['tracking'] ?? null) ? $row['tracking'] : '';
            $rawStatus = is_string($row['status'] ?? null) ? $row['status'] : '';
            if ($tracking === '' || $rawStatus === '') {
                continue;
            }

            $grouped[$tracking][] = [
                'provider_event_id' => isset($row['id']) && (is_string($row['id']) || is_int($row['id'])) ? (string) $row['id'] : null,
                'raw_status' => $rawStatus,
                'description' => is_string($row['reason'] ?? null) ? $row['reason'] : null,
                'location' => is_string($row['center_name'] ?? null) ? $row['center_name'] : null,
                'provider_occurred_at' => is_string($row['date_status'] ?? null) && $row['date_status'] !== '' ? $row['date_status'] : null,
                'raw_payload' => $row,
            ];
        }

        return $grouped;
    }

    public function normalizeStatus(string $rawStatus): ShipmentStatus
    {
        $normalized = mb_strtolower(trim($rawStatus));

        return match (true) {
            str_contains($normalized, 'livré') && ! str_contains($normalized, 'échec') => ShipmentStatus::Delivered,
            str_contains($normalized, 'retourné') => ShipmentStatus::Returned,
            str_contains($normalized, 'retour') => ShipmentStatus::Returning,
            str_contains($normalized, 'échec') || str_contains($normalized, 'tentative') || str_contains($normalized, 'injoignable') => ShipmentStatus::DeliveryFailed,
            str_contains($normalized, 'bureau') || str_contains($normalized, 'stop desk') => ShipmentStatus::AvailableAtPickupPoint,
            str_contains($normalized, 'sorti en livraison') || str_contains($normalized, 'en livraison') => ShipmentStatus::OutForDelivery,
            str_contains($normalized, 'transit') || str_contains($normalized, 'centre') || str_contains($normalized, 'expédié') => ShipmentStatus::InTransit,
            str_contains($normalized, 'ramassé') || str_contains($normalized, 'ramassage') => ShipmentStatus::PickedUp,
            str_contains($normalized, 'annulé') => ShipmentStatus::Cancelled,
            default => ShipmentStatus::Submitted,
        };
    }

    /**
     * @param  array<string, mixed>  $query
     */
    private function sendGet(DeliveryAccount $account, string $path, array $query = []): Response
    {
        $baseUrl = rtrim($account->company->base_url ?? 'https://api.yalidine.app/v1', '/');
        $creds = $account->credentials;

        try {
            $response = Http::connectTimeout(self::CONNECT_TIMEOUT_SECONDS)
                ->timeout(self::TIMEOUT_SECONDS)
                ->withHeaders([
                    'X-API-ID' => $creds['api_id'] ?? '',
                    'X-API-TOKEN' => $creds['api_token'] ?? '',
                ])
                ->acceptJson()
                ->get("{$baseUrl}{$path}", $query);
        } catch (ConnectionException $e) {
            throw DeliveryProviderException::timeout("Yalidine connection timeout: {$e->getMessage()}");
        }

        $this->guardResponse($response);

        return $response;
    }

    /**
     * @param  list<array<string, mixed>>  $payload
     */
    private function sendPost(DeliveryAccount $account, string $path, array $payload): Response
    {
        $baseUrl = rtrim($account->company->base_url ?? 'https://api.yalidine.app/v1', '/');
        $creds = $account->credentials;

        try {
            $response = Http::connectTimeout(self::CONNECT_TIMEOUT_SECONDS)
                ->timeout(self::TIMEOUT_SECONDS)
                ->withHeaders([
                    'X-API-ID' => $creds['api_id'] ?? '',
                    'X-API-TOKEN' => $creds['api_token'] ?? '',
                ])
                ->acceptJson()
                ->post("{$baseUrl}{$path}", $payload);
        } catch (ConnectionException $e) {
            throw DeliveryProviderException::timeout("Yalidine connection timeout: {$e->getMessage()}");
        }

        $this->guardResponse($response);

        return $response;
    }

    private function guardResponse(Response $response): void
    {
        $status = $response->status();

        if ($status === 401 || $status === 403) {
            throw DeliveryProviderException::authFailed('Carrier rejected API credentials.');
        }

        if ($status === 429) {
            $retryAfter = $response->header('Retry-After');
            throw DeliveryProviderException::rateLimited(
                'Carrier rate limit exceeded.',
                is_numeric($retryAfter) ? (int) $retryAfter : 300,
            );
        }

        if ($status >= 400 && $status < 500) {
            throw DeliveryProviderException::validation("Carrier rejected request (HTTP {$status}).");
        }

        if ($status >= 500) {
            throw new DeliveryProviderException("Carrier server error (HTTP {$status}).", 'server_error');
        }
    }
}
