<?php

declare(strict_types=1);

namespace App\Domains\Orders\Actions;

use App\Domains\Catalogs\Models\Commune;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Inventory\Actions\ReleaseReservationAction;
use App\Domains\Inventory\Actions\ReserveStockAction;
use App\Domains\Inventory\Exceptions\InsufficientStockException;
use App\Domains\Orders\Enums\FulfillmentStatus;
use App\Domains\Orders\Models\Order;
use App\Domains\Orders\Models\OrderItem;
use App\Domains\Products\Models\ProductVariant;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * Updates an unfulfilled, active Order's cart items, customer info, delivery details, and totals
 * while safely releasing & re-reserving inventory inside a single transaction.
 */
final class UpdateOrderAction
{
    public function __construct(
        private ReleaseReservationAction $releaseReservation,
        private ReserveStockAction $reserveStock,
        private RecordOrderTimelineEventAction $recordTimeline,
    ) {}

    /**
     * @param  array{
     *     customer_name: string,
     *     customer_phone: string,
     *     secondary_phone?: string|null,
     *     customer_email?: string|null,
     *     wilaya_id?: int|null,
     *     commune_id?: int|null,
     *     delivery_type?: string|null,
     *     desk_name?: string|null,
     *     delivery_address?: string|null,
     *     delivery_fee_minor?: int,
     *     discount_minor?: int,
     *     notes?: string|null,
     *     items: list<array{product_variant_id: int, quantity: int}>
     * }  $data
     *
     * @throws InsufficientStockException
     * @throws InvalidArgumentException
     */
    public function execute(Order $order, array $data, ?User $actor = null): Order
    {
        if ($order->status->isTerminal() || $order->fulfillment_status === FulfillmentStatus::Fulfilled) {
            throw new InvalidArgumentException('Only unfulfilled, active orders can be edited.');
        }

        if ($data['items'] === []) {
            throw new InvalidArgumentException('Order must contain at least one item.');
        }

        return DB::transaction(function () use ($order, $data, $actor): Order {
            /** @var Order $lockedOrder */
            $lockedOrder = Order::query()->lockForUpdate()->findOrFail($order->id);

            $variantIds = array_values(array_unique(array_column($data['items'], 'product_variant_id')));
            $variants = ProductVariant::query()
                ->with('product')
                ->where('organization_id', $lockedOrder->organization_id)
                ->whereIn('id', $variantIds)
                ->get()
                ->keyBy('id');

            if ($variants->count() !== count($variantIds)) {
                throw new InvalidArgumentException('One or more product variants do not belong to this organization.');
            }

            $subtotalMinor = 0;
            $preparedLines = [];
            $reserveLines = [];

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

                $reserveLines[] = [
                    'product_variant_id' => $variant->id,
                    'quantity' => $quantity,
                ];
            }

            // Release previous reservations, replace items, and reserve updated quantities atomically.
            $this->releaseReservation->execute($lockedOrder, $actor, 'Order items updated');
            $lockedOrder->items()->delete();

            foreach ($preparedLines as $line) {
                /** @var ProductVariant $variant */
                $variant = $line['variant'];

                OrderItem::query()->create([
                    'organization_id' => $lockedOrder->organization_id,
                    'order_id' => $lockedOrder->id,
                    'product_id' => $variant->product_id,
                    'product_variant_id' => $variant->id,
                    'product_name' => $variant->product->name ?? 'Product',
                    'variant_name' => $variant->name,
                    'sku' => $variant->sku,
                    'unit_price_minor' => $line['unit_price_minor'],
                    'quantity' => $line['quantity'],
                    'line_total_minor' => $line['line_total_minor'],
                    'currency_code' => $variant->currency_code,
                ]);
            }

            $this->reserveStock->execute($lockedOrder, $reserveLines, $actor);

            $discountMinor = max(0, $data['discount_minor'] ?? 0);
            $deliveryFeeMinor = max(0, $data['delivery_fee_minor'] ?? 0);
            $totalMinor = max(0, $subtotalMinor - $discountMinor + $deliveryFeeMinor);

            $wilaya = isset($data['wilaya_id']) ? Wilaya::query()->find($data['wilaya_id']) : null;
            $commune = isset($data['commune_id']) ? Commune::query()->find($data['commune_id']) : null;

            /** @var array<string, mixed> $metadata */
            $metadata = $lockedOrder->metadata ?? [];
            $secondaryPhone = isset($data['secondary_phone']) && trim($data['secondary_phone']) !== ''
                ? trim($data['secondary_phone'])
                : null;
            $deliveryType = $data['delivery_type'] ?? ($metadata['delivery_type'] ?? 'home');
            $deskName = $deliveryType === 'desk' && isset($data['desk_name']) && trim($data['desk_name']) !== ''
                ? trim($data['desk_name'])
                : null;

            $metadata['secondary_phone'] = $secondaryPhone;
            $metadata['delivery_type'] = $deliveryType;
            $metadata['desk_name'] = $deskName;

            $lockedOrder->update([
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
                'notes' => $data['notes'] ?? null,
                'metadata' => $metadata,
            ]);

            $this->recordTimeline->execute(
                order: $lockedOrder,
                eventType: 'order.updated',
                summary: 'Order items & customer details updated',
                actor: $actor,
                metadata: [
                    'items_count' => count($preparedLines),
                    'total_minor' => $totalMinor,
                ],
            );

            return $lockedOrder->fresh(['items.product', 'timelineEvents.actor', 'store']) ?? $lockedOrder;
        });
    }
}
