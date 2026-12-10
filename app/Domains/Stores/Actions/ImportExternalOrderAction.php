<?php

declare(strict_types=1);

namespace App\Domains\Stores\Actions;

use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Orders\Actions\CreateOrderAction;
use App\Domains\Orders\Enums\OrderSource;
use App\Domains\Orders\Models\Order;
use App\Domains\Products\Models\ProductVariant;
use App\Domains\Stores\Enums\IntegrationPlatform;
use App\Domains\Stores\Models\StoreIntegration;
use App\Models\User;
use Illuminate\Support\Str;
use InvalidArgumentException;

/**
 * Normalizes incoming order payloads from Shopify, WooCommerce, Google Sheets, or Custom Webhooks
 * and imports them idempotently into Souknet's central Orders & Inventory pipeline.
 */
final class ImportExternalOrderAction
{
    public function __construct(
        private readonly CreateOrderAction $createOrder,
    ) {}

    /**
     * @param  array<string, mixed>  $payload
     * @return array{order: Order, deduplicated: bool}
     */
    public function execute(StoreIntegration $integration, array $payload, ?User $actor = null): array
    {
        $organization = $integration->organization;
        if ($organization === null) {
            throw new InvalidArgumentException('Integration organization not found.');
        }

        $normalized = $this->normalizePayload($integration->platform, $payload);
        $externalRef = "{$integration->platform->value}:{$normalized['external_id']}";

        $existing = Order::query()
            ->where('organization_id', $organization->id)
            ->where('external_reference', $externalRef)
            ->first();

        if ($existing !== null) {
            $integration->update([
                'last_synced_at' => now()->utc(),
                'last_error' => null,
            ]);

            return ['order' => $existing, 'deduplicated' => true];
        }

        $resolvedItems = $this->resolveItems($organization->id, $normalized['items'], $integration->default_product_variant_id);
        if ($resolvedItems === []) {
            throw new InvalidArgumentException('No matching product variants found. Map SKUs or set a default fallback variant on the integration.');
        }

        $wilaya = $this->resolveWilaya($normalized['wilaya_hint']);

        $order = $this->createOrder->execute($organization, [
            'store_id' => $integration->store_id,
            'source' => OrderSource::Api->value,
            'external_reference' => $externalRef,
            'customer_name' => $normalized['customer_name'],
            'customer_phone' => $normalized['customer_phone'],
            'customer_email' => $normalized['customer_email'],
            'wilaya_id' => $wilaya?->id,
            'delivery_address' => $normalized['delivery_address'],
            'delivery_fee_minor' => $normalized['delivery_fee_minor'],
            'notes' => $normalized['notes'],
            'requires_confirmation' => $integration->auto_enqueue_confirmation,
            'items' => $resolvedItems,
        ], $actor);

        $integration->update([
            'orders_imported_count' => $integration->orders_imported_count + 1,
            'last_synced_at' => now()->utc(),
            'last_error' => null,
        ]);

        return ['order' => $order, 'deduplicated' => false];
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array{
     *     external_id: string,
     *     customer_name: string,
     *     customer_phone: string,
     *     customer_email: string|null,
     *     wilaya_hint: string|null,
     *     delivery_address: string|null,
     *     delivery_fee_minor: int,
     *     notes: string|null,
     *     items: list<array{sku: string|null, product_variant_id: int|null, quantity: int}>
     * }
     */
    private function normalizePayload(IntegrationPlatform $platform, array $payload): array
    {
        return match ($platform) {
            IntegrationPlatform::Shopify => $this->normalizeShopify($payload),
            IntegrationPlatform::WooCommerce => $this->normalizeWooCommerce($payload),
            IntegrationPlatform::GoogleSheets, IntegrationPlatform::CustomWebhook => $this->normalizeCustom($payload),
        };
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array{
     *     external_id: string,
     *     customer_name: string,
     *     customer_phone: string,
     *     customer_email: string|null,
     *     wilaya_hint: string|null,
     *     delivery_address: string|null,
     *     delivery_fee_minor: int,
     *     notes: string|null,
     *     items: list<array{sku: string|null, product_variant_id: int|null, quantity: int}>
     * }
     */
    private function normalizeShopify(array $payload): array
    {
        /** @var array<string, mixed> $shipping */
        $shipping = is_array($payload['shipping_address'] ?? null) ? $payload['shipping_address'] : [];
        /** @var array<string, mixed> $billing */
        $billing = is_array($payload['billing_address'] ?? null) ? $payload['billing_address'] : [];
        /** @var array<string, mixed> $customer */
        $customer = is_array($payload['customer'] ?? null) ? $payload['customer'] : [];

        $firstName = $this->strVal($shipping['first_name'] ?? $billing['first_name'] ?? $customer['first_name'] ?? '');
        $lastName = $this->strVal($shipping['last_name'] ?? $billing['last_name'] ?? $customer['last_name'] ?? '');
        $name = trim("{$firstName} {$lastName}");
        if ($name === '') {
            $name = $this->strVal($shipping['name'] ?? $billing['name'] ?? $payload['customer_name'] ?? 'Shopify Customer');
        }

        $phone = $this->strVal($shipping['phone'] ?? $billing['phone'] ?? $payload['phone'] ?? $customer['phone'] ?? '');
        if ($phone === '') {
            throw new InvalidArgumentException('Customer phone number is required in Shopify order payload.');
        }

        $items = [];
        if (is_array($payload['line_items'] ?? null)) {
            foreach ($payload['line_items'] as $line) {
                if (! is_array($line)) {
                    continue;
                }
                $items[] = [
                    'sku' => $this->nullableStr($line['sku'] ?? null),
                    'product_variant_id' => null,
                    'quantity' => max(1, (int) ($line['quantity'] ?? 1)),
                ];
            }
        }

        $shippingFeeMinor = 0;
        if (is_array($payload['shipping_lines'] ?? null) && isset($payload['shipping_lines'][0]) && is_array($payload['shipping_lines'][0])) {
            $shippingFeeMinor = (int) round(((float) ($payload['shipping_lines'][0]['price'] ?? 0)) * 100);
        }

        $externalId = $this->strVal($payload['id'] ?? $payload['order_number'] ?? Str::ulid());

        return [
            'external_id' => $externalId,
            'customer_name' => $name,
            'customer_phone' => $phone,
            'customer_email' => $this->nullableStr($payload['email'] ?? $customer['email'] ?? null),
            'wilaya_hint' => $this->nullableStr($shipping['province'] ?? $shipping['city'] ?? $billing['province'] ?? null),
            'delivery_address' => $this->nullableStr($shipping['address1'] ?? $billing['address1'] ?? null),
            'delivery_fee_minor' => max(0, $shippingFeeMinor),
            'notes' => $this->nullableStr($payload['note'] ?? null),
            'items' => $items,
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array{
     *     external_id: string,
     *     customer_name: string,
     *     customer_phone: string,
     *     customer_email: string|null,
     *     wilaya_hint: string|null,
     *     delivery_address: string|null,
     *     delivery_fee_minor: int,
     *     notes: string|null,
     *     items: list<array{sku: string|null, product_variant_id: int|null, quantity: int}>
     * }
     */
    private function normalizeWooCommerce(array $payload): array
    {
        /** @var array<string, mixed> $billing */
        $billing = is_array($payload['billing'] ?? null) ? $payload['billing'] : [];
        /** @var array<string, mixed> $shipping */
        $shipping = is_array($payload['shipping'] ?? null) ? $payload['shipping'] : [];

        $firstName = $this->strVal($billing['first_name'] ?? $shipping['first_name'] ?? '');
        $lastName = $this->strVal($billing['last_name'] ?? $shipping['last_name'] ?? '');
        $name = trim("{$firstName} {$lastName}") ?: 'WooCommerce Customer';

        $phone = $this->strVal($billing['phone'] ?? $payload['customer_phone'] ?? '');
        if ($phone === '') {
            throw new InvalidArgumentException('Customer phone number is required in WooCommerce order payload.');
        }

        $items = [];
        if (is_array($payload['line_items'] ?? null)) {
            foreach ($payload['line_items'] as $line) {
                if (! is_array($line)) {
                    continue;
                }
                $items[] = [
                    'sku' => $this->nullableStr($line['sku'] ?? null),
                    'product_variant_id' => null,
                    'quantity' => max(1, (int) ($line['quantity'] ?? 1)),
                ];
            }
        }

        $externalId = $this->strVal($payload['id'] ?? $payload['number'] ?? Str::ulid());

        return [
            'external_id' => $externalId,
            'customer_name' => $name,
            'customer_phone' => $phone,
            'customer_email' => $this->nullableStr($billing['email'] ?? null),
            'wilaya_hint' => $this->nullableStr($billing['state'] ?? $shipping['state'] ?? $billing['city'] ?? null),
            'delivery_address' => $this->nullableStr($shipping['address_1'] ?? $billing['address_1'] ?? null),
            'delivery_fee_minor' => max(0, (int) round(((float) ($payload['shipping_total'] ?? 0)) * 100)),
            'notes' => $this->nullableStr($payload['customer_note'] ?? null),
            'items' => $items,
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array{
     *     external_id: string,
     *     customer_name: string,
     *     customer_phone: string,
     *     customer_email: string|null,
     *     wilaya_hint: string|null,
     *     delivery_address: string|null,
     *     delivery_fee_minor: int,
     *     notes: string|null,
     *     items: list<array{sku: string|null, product_variant_id: int|null, quantity: int}>
     * }
     */
    private function normalizeCustom(array $payload): array
    {
        $name = trim($this->strVal($payload['customer_name'] ?? ''));
        $phone = trim($this->strVal($payload['customer_phone'] ?? ''));

        if ($name === '' || $phone === '') {
            throw new InvalidArgumentException('Both customer_name and customer_phone are required.');
        }

        $items = [];
        if (is_array($payload['items'] ?? null)) {
            foreach ($payload['items'] as $line) {
                if (! is_array($line)) {
                    continue;
                }
                $items[] = [
                    'sku' => $this->nullableStr($line['sku'] ?? null),
                    'product_variant_id' => isset($line['product_variant_id']) && is_numeric($line['product_variant_id'])
                        ? (int) $line['product_variant_id']
                        : null,
                    'quantity' => max(1, (int) ($line['quantity'] ?? 1)),
                ];
            }
        } elseif (isset($payload['sku']) || isset($payload['product_variant_id']) || isset($payload['quantity'])) {
            $items[] = [
                'sku' => $this->nullableStr($payload['sku'] ?? null),
                'product_variant_id' => isset($payload['product_variant_id']) && is_numeric($payload['product_variant_id'])
                    ? (int) $payload['product_variant_id']
                    : null,
                'quantity' => max(1, (int) ($payload['quantity'] ?? 1)),
            ];
        }

        $deliveryFeeMinor = isset($payload['delivery_fee_minor']) && is_numeric($payload['delivery_fee_minor'])
            ? max(0, (int) $payload['delivery_fee_minor'])
            : max(0, (int) round(((float) ($payload['delivery_fee_dzd'] ?? 0)) * 100));

        $externalId = $this->strVal($payload['external_reference'] ?? $payload['external_id'] ?? Str::ulid());

        return [
            'external_id' => $externalId,
            'customer_name' => $name,
            'customer_phone' => $phone,
            'customer_email' => $this->nullableStr($payload['customer_email'] ?? null),
            'wilaya_hint' => $this->nullableStr($payload['wilaya_code'] ?? $payload['wilaya_name'] ?? $payload['wilaya'] ?? null),
            'delivery_address' => $this->nullableStr($payload['delivery_address'] ?? $payload['address'] ?? null),
            'delivery_fee_minor' => $deliveryFeeMinor,
            'notes' => $this->nullableStr($payload['notes'] ?? null),
            'items' => $items,
        ];
    }

    /**
     * @param  list<array{sku: string|null, product_variant_id: int|null, quantity: int}>  $rawItems
     * @return list<array{product_variant_id: int, quantity: int}>
     */
    private function resolveItems(int $organizationId, array $rawItems, ?int $defaultVariantId): array
    {
        if ($rawItems === [] && $defaultVariantId !== null) {
            return [['product_variant_id' => $defaultVariantId, 'quantity' => 1]];
        }

        $resolved = [];
        foreach ($rawItems as $line) {
            $variant = null;

            if ($line['product_variant_id'] !== null) {
                $variant = ProductVariant::query()
                    ->where('organization_id', $organizationId)
                    ->whereKey($line['product_variant_id'])
                    ->first();
            }

            if ($variant === null && $line['sku'] !== null) {
                $variant = ProductVariant::query()
                    ->where('organization_id', $organizationId)
                    ->where('sku', $line['sku'])
                    ->first();
            }

            if ($variant === null && $defaultVariantId !== null) {
                $variant = ProductVariant::query()
                    ->where('organization_id', $organizationId)
                    ->whereKey($defaultVariantId)
                    ->first();
            }

            if ($variant !== null) {
                $resolved[] = [
                    'product_variant_id' => $variant->id,
                    'quantity' => $line['quantity'],
                ];
            }
        }

        return $resolved;
    }

    private function resolveWilaya(?string $hint): ?Wilaya
    {
        if ($hint === null || trim($hint) === '') {
            return null;
        }

        $trimmed = trim($hint);
        if (ctype_digit($trimmed)) {
            $code = str_pad($trimmed, 2, '0', STR_PAD_LEFT);

            return Wilaya::query()->where('code', $code)->first();
        }

        return Wilaya::query()
            ->whereRaw('LOWER(name_fr) = ?', [Str::lower($trimmed)])
            ->orWhere('name_ar', $trimmed)
            ->first();
    }

    private function strVal(mixed $value): string
    {
        return is_scalar($value) ? (string) $value : '';
    }

    private function nullableStr(mixed $value): ?string
    {
        if (! is_scalar($value)) {
            return null;
        }
        $trimmed = trim((string) $value);

        return $trimmed !== '' ? $trimmed : null;
    }
}
