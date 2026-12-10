<?php

declare(strict_types=1);

namespace App\Domains\Stores\Actions;

use App\Domains\Inventory\Exceptions\InsufficientStockException;
use App\Domains\Stores\Enums\IntegrationPlatform;
use App\Domains\Stores\Models\StoreIntegration;
use App\Models\User;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use InvalidArgumentException;

/**
 * Pulls existing historical/open orders from an external platform (Shopify, WooCommerce,
 * Google Sheets CSV, or Custom JSON API) and imports them idempotently before ongoing webhook sync.
 */
final class SyncExternalOrdersAction
{
    public function __construct(
        private readonly ImportExternalOrderAction $importOrder,
    ) {}

    /**
     * @return array{imported: int, deduplicated: int, failed: int, errors: list<string>}
     */
    public function execute(StoreIntegration $integration, ?User $actor = null): array
    {
        if ($integration->external_store_url === null || trim($integration->external_store_url) === '') {
            throw new InvalidArgumentException('Configure an External Store / Sheet URL on this integration to sync existing orders.');
        }

        try {
            $rawOrders = match ($integration->platform) {
                IntegrationPlatform::Shopify => $this->fetchShopifyOrders($integration),
                IntegrationPlatform::WooCommerce => $this->fetchWooCommerceOrders($integration),
                IntegrationPlatform::GoogleSheets => $this->fetchGoogleSheetOrders($integration),
                IntegrationPlatform::CustomWebhook => $this->fetchCustomApiOrders($integration),
            };
        } catch (ConnectionException $e) {
            $message = 'Could not reach external store: '.$e->getMessage();
            $integration->update(['last_error' => $message]);

            throw new InvalidArgumentException($message, previous: $e);
        }

        $imported = 0;
        $deduplicated = 0;
        $failed = 0;
        $errors = [];

        foreach ($rawOrders as $payload) {
            try {
                $result = $this->importOrder->execute($integration, $payload, $actor);
                if ($result['deduplicated']) {
                    $deduplicated++;
                } else {
                    $imported++;
                }
            } catch (InsufficientStockException|InvalidArgumentException $e) {
                $failed++;
                if (count($errors) < 5) {
                    $errors[] = $e->getMessage();
                }
            }
        }

        $integration->update([
            'last_synced_at' => now()->utc(),
            'last_error' => $errors !== [] ? implode(' | ', $errors) : null,
        ]);

        return [
            'imported' => $imported,
            'deduplicated' => $deduplicated,
            'failed' => $failed,
            'errors' => $errors,
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function fetchShopifyOrders(StoreIntegration $integration): array
    {
        $token = $integration->api_key;
        if ($token === null || trim($token) === '') {
            throw new InvalidArgumentException('Shopify Admin API Access Token is required to sync existing Shopify orders.');
        }

        $baseUrl = rtrim((string) $integration->external_store_url, '/');
        $response = Http::timeout(20)
            ->withHeaders(['X-Shopify-Access-Token' => trim($token)])
            ->get("{$baseUrl}/admin/api/2025-01/orders.json", [
                'status' => 'any',
                'limit' => 50,
            ]);

        if (! $response->successful()) {
            $message = "Shopify API returned HTTP {$response->status()}.";
            $integration->update(['last_error' => $message]);

            throw new InvalidArgumentException($message);
        }

        $orders = $response->json('orders');

        return is_array($orders) ? $this->filterAssocList($orders) : [];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function fetchWooCommerceOrders(StoreIntegration $integration): array
    {
        $consumerKey = $integration->api_key;
        $consumerSecret = $integration->api_secret;
        if ($consumerKey === null || trim($consumerKey) === '' || $consumerSecret === null || trim($consumerSecret) === '') {
            throw new InvalidArgumentException('WooCommerce Consumer Key and Consumer Secret are required to sync existing orders.');
        }

        $baseUrl = rtrim((string) $integration->external_store_url, '/');
        $response = Http::timeout(20)
            ->withBasicAuth(trim($consumerKey), trim($consumerSecret))
            ->get("{$baseUrl}/wp-json/wc/v3/orders", [
                'per_page' => 50,
            ]);

        if (! $response->successful()) {
            $message = "WooCommerce API returned HTTP {$response->status()}.";
            $integration->update(['last_error' => $message]);

            throw new InvalidArgumentException($message);
        }

        $orders = $response->json();

        return is_array($orders) ? $this->filterAssocList($orders) : [];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function fetchGoogleSheetOrders(StoreIntegration $integration): array
    {
        $csvUrl = $this->normalizeGoogleSheetCsvUrl((string) $integration->external_store_url);
        $response = Http::timeout(20)->get($csvUrl);

        if (! $response->successful()) {
            $message = "Google Sheet fetch returned HTTP {$response->status()}. Make sure the sheet is shared with 'Anyone with the link can view'.";
            $integration->update(['last_error' => $message]);

            throw new InvalidArgumentException($message);
        }

        return $this->parseCsvToPayloads($response->body());
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function fetchCustomApiOrders(StoreIntegration $integration): array
    {
        $url = trim((string) $integration->external_store_url);
        $request = Http::timeout(20)
            ->acceptJson()
            ->withHeaders(['X-Souknet-Secret' => $integration->webhook_secret]);

        if ($integration->api_key !== null && trim($integration->api_key) !== '') {
            $request = $request->withToken(trim($integration->api_key));
        }

        $response = $request->get($url);

        if (! $response->successful()) {
            $message = "External orders endpoint returned HTTP {$response->status()}.";
            $integration->update(['last_error' => $message]);

            throw new InvalidArgumentException($message);
        }

        $json = $response->json();
        if (! is_array($json)) {
            return [];
        }

        if (isset($json['orders']) && is_array($json['orders'])) {
            return $this->filterAssocList($json['orders']);
        }
        if (isset($json['data']) && is_array($json['data'])) {
            return $this->filterAssocList($json['data']);
        }

        return $this->filterAssocList($json);
    }

    private function normalizeGoogleSheetCsvUrl(string $url): string
    {
        $trimmed = trim($url);
        if (str_contains($trimmed, 'format=csv') || str_contains($trimmed, 'output=csv')) {
            return $trimmed;
        }

        if (preg_match('#/spreadsheets/d/([a-zA-Z0-9_-]+)#', $trimmed, $matches) === 1) {
            $sheetId = $matches[1];
            $gid = null;
            if (preg_match('/[?&#]gid=([0-9]+)/', $trimmed, $gidMatches) === 1) {
                $gid = $gidMatches[1];
            }

            return "https://docs.google.com/spreadsheets/d/{$sheetId}/export?format=csv".($gid !== null ? "&gid={$gid}" : '');
        }

        return $trimmed;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function parseCsvToPayloads(string $csv): array
    {
        $lines = preg_split("/\r\n|\n|\r/", trim($csv));
        if (! is_array($lines) || count($lines) < 2) {
            return [];
        }

        $rawHeaders = str_getcsv($lines[0]);
        $headers = array_map(
            static fn (?string $h): string => Str::snake(Str::lower(trim((string) $h))),
            $rawHeaders,
        );

        $payloads = [];
        $lineCount = count($lines);
        for ($i = 1; $i < $lineCount; $i++) {
            $line = trim($lines[$i]);
            if ($line === '') {
                continue;
            }

            $values = str_getcsv($line);
            /** @var array<string, string> $row */
            $row = [];
            foreach ($headers as $idx => $key) {
                if ($key !== '') {
                    $row[$key] = trim((string) ($values[$idx] ?? ''));
                }
            }

            $name = $row['customer_name'] ?? $row['name'] ?? $row['full_name'] ?? $row['client'] ?? '';
            $phone = $row['customer_phone'] ?? $row['phone'] ?? $row['telephone'] ?? $row['tel'] ?? '';
            if ($name === '' || $phone === '') {
                continue;
            }

            $rowNumber = $i + 1;
            $externalRef = $row['external_reference'] ?? $row['order_id'] ?? $row['reference'] ?? $row['id'] ?? "SHEET-ROW-{$rowNumber}";
            $sku = $row['sku'] ?? $row['product_sku'] ?? null;
            $qty = max(1, (int) ($row['quantity'] ?? $row['qty'] ?? 1));

            $payloads[] = [
                'external_reference' => $externalRef !== '' ? $externalRef : "SHEET-ROW-{$rowNumber}",
                'customer_name' => $name,
                'customer_phone' => $phone,
                'customer_email' => ($row['email'] ?? $row['customer_email'] ?? '') !== '' ? ($row['email'] ?? $row['customer_email']) : null,
                'wilaya_code' => ($row['wilaya_code'] ?? $row['wilaya'] ?? $row['wilaya_name'] ?? '') !== '' ? ($row['wilaya_code'] ?? $row['wilaya'] ?? $row['wilaya_name']) : null,
                'delivery_address' => ($row['delivery_address'] ?? $row['address'] ?? '') !== '' ? ($row['delivery_address'] ?? $row['address']) : null,
                'delivery_fee_dzd' => is_numeric($row['delivery_fee_dzd'] ?? $row['delivery_fee'] ?? null)
                    ? (float) ($row['delivery_fee_dzd'] ?? $row['delivery_fee'])
                    : 0,
                'notes' => ($row['notes'] ?? $row['note'] ?? '') !== '' ? ($row['notes'] ?? $row['note']) : null,
                'items' => [
                    [
                        'sku' => $sku !== '' ? $sku : null,
                        'quantity' => $qty,
                    ],
                ],
            ];
        }

        return $payloads;
    }

    /**
     * @param  array<mixed>  $items
     * @return list<array<string, mixed>>
     */
    private function filterAssocList(array $items): array
    {
        $result = [];
        foreach ($items as $item) {
            if (is_array($item)) {
                /** @var array<string, mixed> $typed */
                $typed = $item;
                $result[] = $typed;
            }
        }

        return $result;
    }
}
