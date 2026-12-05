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
 * Technical API driver for ZR Express (Procolis API).
 */
final class ZrExpressDriver implements DeliveryProviderContract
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
        ];
    }

    public function validateCredentials(DeliveryAccount $account): bool
    {
        $response = $this->sendGet($account, '/token');

        return $response->successful();
    }

    public function createShipment(DeliveryAccount $account, Shipment $shipment): array
    {
        $order = $shipment->order;
        $payload = [
            'Colis' => [[
                'Tracking' => $shipment->idempotency_key,
                'Client' => $order->customer_name ?? 'Customer',
                'MobileA' => $order->customer_phone ?? '',
                'Adresse' => $order->delivery_address ?? '',
                'Commune' => $order->commune_name ?? '',
                'IDWilaya' => $order->wilaya->code ?? '16',
                'Total' => intdiv($shipment->cod_amount_minor, 100),
                'TypeLivraison' => $shipment->delivery_method->value === 'stop_desk' ? 1 : 0,
            ]],
        ];

        $response = $this->sendPost($account, '/add_colis', $payload);
        $json = $response->json();

        if (! is_array($json)) {
            throw new DeliveryProviderException('Malformed JSON response from ZR Express.', 'server_error');
        }

        $tracking = is_string($json['Tracking'] ?? null)
            ? $json['Tracking']
            : $shipment->idempotency_key;

        return [
            'provider_reference' => $tracking,
            'tracking_number' => $tracking,
            'raw_status' => 'En Préparation',
            'raw_payload' => $json,
        ];
    }

    public function findShipmentByReference(DeliveryAccount $account, string $orderReference): ?array
    {
        $batch = $this->fetchTrackingBatch($account, [$orderReference]);
        $events = $batch[$orderReference] ?? [];

        if ($events === []) {
            return null;
        }

        $latest = $events[0];

        return [
            'provider_reference' => $orderReference,
            'tracking_number' => $orderReference,
            'raw_status' => $latest['raw_status'],
            'raw_payload' => $latest['raw_payload'],
        ];
    }

    public function fetchTrackingBatch(DeliveryAccount $account, array $trackingNumbers): array
    {
        if ($trackingNumbers === []) {
            return [];
        }

        $response = $this->sendPost($account, '/lire', [
            'Colis' => array_map(static fn (string $t): array => ['Tracking' => $t], $trackingNumbers),
        ]);

        $json = $response->json();
        $rows = is_array($json['Colis'] ?? null) ? $json['Colis'] : [];

        /** @var array<string, list<array{provider_event_id: string|null, raw_status: string, description: string|null, location: string|null, provider_occurred_at: string|null, raw_payload: array<string, mixed>}>> $grouped */
        $grouped = [];

        foreach ($rows as $row) {
            if (! is_array($row)) {
                continue;
            }

            $tracking = is_string($row['Tracking'] ?? null) ? $row['Tracking'] : '';
            $rawStatus = is_string($row['Situation'] ?? null) ? $row['Situation'] : '';
            if ($tracking === '' || $rawStatus === '') {
                continue;
            }

            $grouped[$tracking][] = [
                'provider_event_id' => null,
                'raw_status' => $rawStatus,
                'description' => is_string($row['Note'] ?? null) ? $row['Note'] : null,
                'location' => is_string($row['Wilaya'] ?? null) ? $row['Wilaya'] : null,
                'provider_occurred_at' => is_string($row['DateH_Action'] ?? null) && $row['DateH_Action'] !== '' ? $row['DateH_Action'] : null,
                'raw_payload' => $row,
            ];
        }

        return $grouped;
    }

    public function normalizeStatus(string $rawStatus): ShipmentStatus
    {
        $normalized = mb_strtolower(trim($rawStatus));

        return match (true) {
            str_contains($normalized, 'livré') && ! str_contains($normalized, 'non') => ShipmentStatus::Delivered,
            str_contains($normalized, 'retour client') || str_contains($normalized, 'retourné') => ShipmentStatus::Returned,
            str_contains($normalized, 'retour') => ShipmentStatus::Returning,
            str_contains($normalized, 'échec') || str_contains($normalized, 'client ne répond') || str_contains($normalized, 'reporté') => ShipmentStatus::DeliveryFailed,
            str_contains($normalized, 'bureau') => ShipmentStatus::AvailableAtPickupPoint,
            str_contains($normalized, 'en livraison') => ShipmentStatus::OutForDelivery,
            str_contains($normalized, 'transit') || str_contains($normalized, 'reçu') => ShipmentStatus::InTransit,
            str_contains($normalized, 'ramass') => ShipmentStatus::PickedUp,
            str_contains($normalized, 'annul') => ShipmentStatus::Cancelled,
            default => ShipmentStatus::Submitted,
        };
    }

    private function sendGet(DeliveryAccount $account, string $path): Response
    {
        $baseUrl = rtrim($account->company->base_url ?? 'https://procolis.com/api_v1', '/');
        $creds = $account->credentials;

        try {
            $response = Http::connectTimeout(self::CONNECT_TIMEOUT_SECONDS)
                ->timeout(self::TIMEOUT_SECONDS)
                ->withHeaders([
                    'token' => $creds['api_token'] ?? '',
                    'key' => $creds['api_key'] ?? '',
                ])
                ->acceptJson()
                ->get("{$baseUrl}{$path}");
        } catch (ConnectionException $e) {
            throw DeliveryProviderException::timeout("ZR Express connection timeout: {$e->getMessage()}");
        }

        $this->guardResponse($response);

        return $response;
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function sendPost(DeliveryAccount $account, string $path, array $payload): Response
    {
        $baseUrl = rtrim($account->company->base_url ?? 'https://procolis.com/api_v1', '/');
        $creds = $account->credentials;

        try {
            $response = Http::connectTimeout(self::CONNECT_TIMEOUT_SECONDS)
                ->timeout(self::TIMEOUT_SECONDS)
                ->withHeaders([
                    'token' => $creds['api_token'] ?? '',
                    'key' => $creds['api_key'] ?? '',
                ])
                ->acceptJson()
                ->post("{$baseUrl}{$path}", $payload);
        } catch (ConnectionException $e) {
            throw DeliveryProviderException::timeout("ZR Express connection timeout: {$e->getMessage()}");
        }

        $this->guardResponse($response);

        return $response;
    }

    private function guardResponse(Response $response): void
    {
        $status = $response->status();

        if ($status === 401 || $status === 403) {
            throw DeliveryProviderException::authFailed('ZR Express rejected API credentials.');
        }

        if ($status === 429) {
            $retryAfter = $response->header('Retry-After');
            throw DeliveryProviderException::rateLimited(
                'ZR Express rate limit exceeded.',
                is_numeric($retryAfter) ? (int) $retryAfter : 300,
            );
        }

        if ($status >= 400 && $status < 500) {
            throw DeliveryProviderException::validation("ZR Express rejected request (HTTP {$status}).");
        }

        if ($status >= 500) {
            throw new DeliveryProviderException("ZR Express server error (HTTP {$status}).", 'server_error');
        }
    }
}
