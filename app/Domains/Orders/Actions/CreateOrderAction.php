<?php

declare(strict_types=1);

namespace App\Domains\Orders\Actions;

use App\Domains\Catalogs\Models\Commune;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Customers\Actions\FindOrCreateCustomerAction;
use App\Domains\Inventory\Actions\ReserveStockAction;
use App\Domains\Orders\Enums\ConfirmationStatus;
use App\Domains\Orders\Enums\DeliveryStatus;
use App\Domains\Orders\Enums\FulfillmentStatus;
use App\Domains\Orders\Enums\OrderSource;
use App\Domains\Orders\Enums\OrderStatus;
use App\Domains\Orders\Enums\PaymentStatus;
use App\Domains\Orders\Events\OrderCreated;
use App\Domains\Orders\Models\Order;
use App\Domains\Orders\Models\OrderItem;
use App\Domains\Organizations\Models\Organization;
use App\Domains\Products\Models\ProductVariant;
use App\Domains\Stores\Models\Store;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;

/**
 * Central transactional Order creation action (FR-09, BR-14, BR-15, BR-16).
 * - Computes all prices and totals server-side from authoritative ProductVariant prices.
 * - Upserts Customer by normalized phone (UD-05) and writes immutable snapshots.
 * - Enforces idempotency on (organization_id, source, external_reference).
 * - Reserves stock atomically on creation (UD-04).
 */
final class CreateOrderAction
{
    public function __construct(
        private readonly FindOrCreateCustomerAction $findOrCreateCustomer,
        private readonly ReserveStockAction $reserveStock,
        private readonly RecordOrderTimelineEventAction $recordTimeline,
    ) {}

    /**
     * @param  array{
     *     store_id?: int|null,
     *     source?: string,
     *     external_reference?: string|null,
     *     requires_confirmation?: bool,
     *     customer_name: string,
     *     customer_phone: string,
     *     customer_email?: string|null,
     *     wilaya_id?: int|null,
     *     commune_id?: int|null,
     *     delivery_address?: string|null,
     *     discount_minor?: int,
     *     delivery_fee_minor?: int,
     *     notes?: string|null,
     *     metadata?: array<string, mixed>,
     *     items: list<array{product_variant_id: int, quantity: int}>
     * }  $data
     */
    public function execute(Organization $organization, array $data, ?User $actor = null): Order
    {
        if ($data['items'] === []) {
            throw new InvalidArgumentException('An order must contain at least one item.');
        }

        $source = isset($data['source']) ? OrderSource::from($data['source']) : OrderSource::Manual;
        $externalRef = isset($data['external_reference']) && trim($data['external_reference']) !== ''
            ? trim($data['external_reference'])
            : null;

        // Idempotent duplicate check for external orders (BR-16).
        if ($externalRef !== null) {
            $existing = Order::query()
                ->where('organization_id', $organization->id)
                ->where('source', $source)
                ->where('external_reference', $externalRef)
                ->first();

            if ($existing !== null) {
                return $existing->load(['items', 'timelineEvents']);
            }
        }

        $order = DB::transaction(function () use ($organization, $data, $source, $externalRef, $actor): Order {
            $storeId = $data['store_id'] ?? null;
            if ($storeId !== null) {
                $storeExists = Store::query()
                    ->where('id', $storeId)
                    ->where('organization_id', $organization->id)
                    ->exists();

                if (! $storeExists) {
                    throw new InvalidArgumentException('Selected store does not belong to this organization.');
                }
            }

            $variantIds = array_values(array_unique(array_column($data['items'], 'product_variant_id')));
            $variants = ProductVariant::query()
                ->with('product')
                ->where('organization_id', $organization->id)
                ->whereIn('id', $variantIds)
                ->get()
                ->keyBy('id');

            if ($variants->count() !== count($variantIds)) {
                throw new InvalidArgumentException('One or more product variants do not belong to this organization.');
            }

            $subtotalMinor = 0;
            $preparedLines = [];
            foreach ($data['items'] as $line) {
                $quantity = $line['quantity'];
                if ($quantity < 1) {
                    throw new InvalidArgumentException('Item quantity must be at least 1.');
                }

                /** @var ProductVariant $variant */
                $variant = $variants->get($line['product_variant_id']);
                $unitPriceMinor = $variant->price_minor;
                $lineTotalMinor = $unitPriceMinor * $quantity;
                $subtotalMinor += $lineTotalMinor;

                $preparedLines[] = [
                    'variant' => $variant,
                    'quantity' => $quantity,
                    'unit_price_minor' => $unitPriceMinor,
                    'line_total_minor' => $lineTotalMinor,
                ];
            }

            $discountMinor = max(0, $data['discount_minor'] ?? 0);
            $deliveryFeeMinor = max(0, $data['delivery_fee_minor'] ?? 0);
            $totalMinor = max(0, $subtotalMinor - $discountMinor + $deliveryFeeMinor);

            $wilaya = isset($data['wilaya_id']) ? Wilaya::query()->find($data['wilaya_id']) : null;
            $commune = isset($data['commune_id']) ? Commune::query()->find($data['commune_id']) : null;

            $customer = $this->findOrCreateCustomer->execute($organization, [
                'full_name' => $data['customer_name'],
                'phone' => $data['customer_phone'],
                'email' => $data['customer_email'] ?? null,
                'wilaya_id' => $wilaya?->id,
                'commune_id' => $commune?->id,
                'address_line' => $data['delivery_address'] ?? null,
            ]);

            /** @var array<string, mixed> $confSettings */
            $confSettings = is_array($organization->settings['confirmation'] ?? null)
                ? $organization->settings['confirmation']
                : [];
            $orgConfMode = is_string($confSettings['mode'] ?? null) ? $confSettings['mode'] : 'none';
            $requiresConfirmation = $data['requires_confirmation'] ?? ($orgConfMode !== 'none');
            $initialStatus = $requiresConfirmation ? OrderStatus::Pending : OrderStatus::Accepted;
            $initialConfirmation = $requiresConfirmation ? ConfirmationStatus::Pending : ConfirmationStatus::NotRequired;

            $order = Order::query()->create([
                'ulid' => (string) Str::ulid(),
                'organization_id' => $organization->id,
                'store_id' => $storeId,
                'customer_id' => $customer->id,
                'reference' => $this->generateReference(),
                'source' => $source,
                'external_reference' => $externalRef,
                'status' => $initialStatus,
                'confirmation_status' => $initialConfirmation,
                'fulfillment_status' => FulfillmentStatus::Pending,
                'delivery_status' => DeliveryStatus::Unassigned,
                'payment_method' => 'cod',
                'payment_status' => PaymentStatus::Unpaid,
                'customer_name' => trim($data['customer_name']),
                'customer_phone' => trim($data['customer_phone']),
                'customer_email' => $data['customer_email'] ?? null,
                'wilaya_id' => $wilaya?->id,
                'wilaya_name' => $wilaya?->name_fr,
                'commune_id' => $commune?->id,
                'commune_name' => $commune?->name_fr,
                'delivery_address' => $data['delivery_address'] ?? null,
                'subtotal_minor' => $subtotalMinor,
                'discount_minor' => $discountMinor,
                'delivery_fee_minor' => $deliveryFeeMinor,
                'total_minor' => $totalMinor,
                'currency_code' => $organization->default_currency_code,
                'notes' => $data['notes'] ?? null,
                'metadata' => $data['metadata'] ?? [],
            ]);

            foreach ($preparedLines as $line) {
                /** @var ProductVariant $variant */
                $variant = $line['variant'];
                OrderItem::query()->create([
                    'organization_id' => $organization->id,
                    'order_id' => $order->id,
                    'product_id' => $variant->product_id,
                    'product_variant_id' => $variant->id,
                    'product_name' => $variant->product->name ?? 'Product',
                    'variant_name' => $variant->name,
                    'sku' => $variant->sku,
                    'unit_price_minor' => $line['unit_price_minor'],
                    'quantity' => $line['quantity'],
                    'line_total_minor' => $line['line_total_minor'],
                    'currency_code' => $organization->default_currency_code,
                ]);
            }

            // Reserve inventory atomically on order creation (UD-04).
            $this->reserveStock->execute($order, $data['items'], $actor);

            $this->recordTimeline->execute(
                order: $order,
                eventType: 'order.created',
                summary: "Order {$order->reference} created via {$source->value}",
                actor: $actor,
                metadata: ['source' => $source->value, 'total_minor' => $totalMinor],
            );

            return $order;
        });

        DB::afterCommit(static function () use ($order, $source): void {
            OrderCreated::dispatch($order->id, $order->organization_id, $source->value);
        });

        return $order->load(['items', 'timelineEvents']);
    }

    private function generateReference(): string
    {
        return 'ORD-'.now()->utc()->format('ymd').'-'.strtoupper(Str::random(6));
    }
}
