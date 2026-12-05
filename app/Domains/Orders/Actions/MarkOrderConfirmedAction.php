<?php

declare(strict_types=1);

namespace App\Domains\Orders\Actions;

use App\Domains\Orders\Enums\ConfirmationStatus;
use App\Domains\Orders\Enums\FulfillmentStatus;
use App\Domains\Orders\Enums\OrderStatus;
use App\Domains\Orders\Events\OrderConfirmed;
use App\Domains\Orders\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * Owning-domain synchronous contract invoked by Confirmation when an order is confirmed.
 */
final class MarkOrderConfirmedAction
{
    public function __construct(
        private readonly RecordOrderTimelineEventAction $recordTimeline,
    ) {}

    public function execute(Order $order, ?User $actor = null): Order
    {
        $updated = DB::transaction(function () use ($order, $actor): Order {
            $locked = Order::query()->lockForUpdate()->findOrFail($order->id);

            if ($locked->status === OrderStatus::Cancelled || $locked->status === OrderStatus::Completed) {
                throw new InvalidArgumentException("Cannot confirm an order in terminal status [{$locked->status->value}].");
            }

            $locked->update([
                'status' => OrderStatus::Accepted,
                'confirmation_status' => ConfirmationStatus::Confirmed,
                'fulfillment_status' => FulfillmentStatus::Pending,
            ]);

            $this->recordTimeline->execute(
                order: $locked,
                eventType: 'confirmation.confirmed',
                summary: "Order {$locked->reference} confirmed with customer.",
                actor: $actor,
            );

            return $locked->refresh();
        });

        DB::afterCommit(static function () use ($updated, $actor): void {
            OrderConfirmed::dispatch($updated->id, $updated->organization_id, $actor?->id);
        });

        return $updated;
    }
}
