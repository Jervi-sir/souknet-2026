<?php

declare(strict_types=1);

namespace App\Domains\Inventory\Actions;

use App\Domains\Inventory\Enums\StockMovementType;
use App\Domains\Inventory\Enums\StockReservationStatus;
use App\Domains\Inventory\Exceptions\InsufficientStockException;
use App\Domains\Inventory\Models\InventoryItem;
use App\Domains\Inventory\Models\StockMovement;
use App\Domains\Inventory\Models\StockReservation;
use App\Domains\Orders\Models\Order;
use App\Domains\Products\Models\ProductVariant;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Concurrency-safe stock reservation for an Order (BR-09, BR-10).
 * Locks InventoryItem rows in ascending product_variant_id order to prevent deadlocks.
 */
final class ReserveStockAction
{
    /**
     * @param  list<array{product_variant_id: int, quantity: int}>  $lines
     */
    public function execute(Order $order, array $lines, ?User $actor = null): void
    {
        if ($lines === []) {
            return;
        }

        // Aggregate quantities by variant and sort ascending to enforce deterministic lock order.
        /** @var array<int, int> $requestedByVariant */
        $requestedByVariant = [];
        foreach ($lines as $line) {
            $variantId = $line['product_variant_id'];
            $requestedByVariant[$variantId] = ($requestedByVariant[$variantId] ?? 0) + $line['quantity'];
        }
        ksort($requestedByVariant);

        DB::transaction(static function () use ($order, $requestedByVariant, $actor): void {
            $variantIds = array_keys($requestedByVariant);

            $variants = ProductVariant::query()
                ->with('product')
                ->where('organization_id', $order->organization_id)
                ->whereIn('id', $variantIds)
                ->get()
                ->keyBy('id');

            foreach ($requestedByVariant as $variantId => $qty) {
                $variant = $variants->get($variantId);
                if ($variant === null || $variant->product === null || ! $variant->product->track_inventory) {
                    continue;
                }

                $inventoryItem = InventoryItem::query()
                    ->where('organization_id', $order->organization_id)
                    ->where('product_variant_id', $variantId)
                    ->lockForUpdate()
                    ->first();

                if ($inventoryItem === null) {
                    $inventoryItem = InventoryItem::query()->create([
                        'organization_id' => $order->organization_id,
                        'product_variant_id' => $variantId,
                        'physical_qty' => 0,
                        'reserved_qty' => 0,
                        'damaged_qty' => 0,
                    ]);
                    $inventoryItem = InventoryItem::query()->lockForUpdate()->findOrFail($inventoryItem->id);
                }

                $available = $inventoryItem->availableQty();
                if (! $variant->product->allow_overselling && $available < $qty) {
                    throw new InsufficientStockException($variantId, $qty, $available);
                }

                $inventoryItem->update([
                    'reserved_qty' => $inventoryItem->reserved_qty + $qty,
                ]);

                StockReservation::query()->create([
                    'organization_id' => $order->organization_id,
                    'inventory_item_id' => $inventoryItem->id,
                    'order_id' => $order->id,
                    'quantity' => $qty,
                    'status' => StockReservationStatus::Active,
                ]);

                StockMovement::query()->create([
                    'organization_id' => $order->organization_id,
                    'inventory_item_id' => $inventoryItem->id,
                    'type' => StockMovementType::Reserved,
                    'quantity_delta' => -$qty,
                    'actor_id' => $actor?->id,
                    'reference_type' => Order::class,
                    'reference_id' => $order->id,
                    'notes' => "Reserved for order {$order->reference}",
                    'created_at' => now()->utc(),
                ]);
            }
        });
    }
}
