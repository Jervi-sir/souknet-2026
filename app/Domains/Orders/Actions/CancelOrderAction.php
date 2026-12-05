<?php

declare(strict_types=1);

namespace App\Domains\Orders\Actions;

use App\Domains\Inventory\Actions\ReleaseReservationAction;
use App\Domains\Orders\Enums\DeliveryStatus;
use App\Domains\Orders\Enums\FulfillmentStatus;
use App\Domains\Orders\Enums\OrderStatus;
use App\Domains\Orders\Events\OrderCancelled;
use App\Domains\Orders\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

final class CancelOrderAction
{
    public function __construct(
        private readonly ReleaseReservationAction $releaseReservation,
        private readonly RecordOrderTimelineEventAction $recordTimeline,
    ) {}

    public function execute(Order $order, string $reason = 'Cancelled by operator', ?User $actor = null): Order
    {
        $updated = DB::transaction(function () use ($order, $reason, $actor): Order {
            $locked = Order::query()->lockForUpdate()->findOrFail($order->id);

            if ($locked->status->isTerminal()) {
                throw new InvalidArgumentException("Order {$locked->reference} is already {$locked->status->value}.");
            }

            if ($locked->delivery_status === DeliveryStatus::Delivered) {
                throw new InvalidArgumentException("Delivered order {$locked->reference} cannot be cancelled.");
            }

            $locked->update([
                'status' => OrderStatus::Cancelled,
                'fulfillment_status' => FulfillmentStatus::Cancelled,
            ]);

            $this->releaseReservation->execute($locked, $actor, $reason);

            $this->recordTimeline->execute(
                order: $locked,
                eventType: 'order.cancelled',
                summary: "Order cancelled: {$reason}",
                actor: $actor,
                metadata: ['reason' => $reason],
            );

            return $locked->refresh();
        });

        DB::afterCommit(static function () use ($updated, $reason, $actor): void {
            OrderCancelled::dispatch($updated->id, $updated->organization_id, $reason, $actor?->id);
        });

        return $updated;
    }
}
