<?php

declare(strict_types=1);

namespace App\Domains\Inventory\Actions;

use App\Domains\Inventory\Enums\StockMovementType;
use App\Domains\Inventory\Enums\StockReservationStatus;
use App\Domains\Inventory\Models\InventoryItem;
use App\Domains\Inventory\Models\StockMovement;
use App\Domains\Inventory\Models\StockReservation;
use App\Domains\Orders\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Releases active stock reservations when an Order is cancelled pre-dispatch (BR-11).
 */
final class ReleaseReservationAction
{
    public function execute(Order $order, ?User $actor = null, string $reason = 'Order cancelled'): void
    {
        DB::transaction(static function () use ($order, $actor, $reason): void {
            $reservations = StockReservation::query()
                ->where('organization_id', $order->organization_id)
                ->where('order_id', $order->id)
                ->where('status', StockReservationStatus::Active)
                ->orderBy('inventory_item_id')
                ->lockForUpdate()
                ->get();

            foreach ($reservations as $reservation) {
                $item = InventoryItem::query()->lockForUpdate()->findOrFail($reservation->inventory_item_id);

                $item->update([
                    'reserved_qty' => max(0, $item->reserved_qty - $reservation->quantity),
                ]);

                $reservation->update(['status' => StockReservationStatus::Released]);

                StockMovement::query()->create([
                    'organization_id' => $order->organization_id,
                    'inventory_item_id' => $item->id,
                    'type' => StockMovementType::ReservationReleased,
                    'quantity_delta' => $reservation->quantity,
                    'actor_id' => $actor?->id,
                    'reference_type' => Order::class,
                    'reference_id' => $order->id,
                    'notes' => "{$reason} ({$order->reference})",
                    'created_at' => now()->utc(),
                ]);
            }
        });
    }
}
