<?php

declare(strict_types=1);

namespace App\Domains\Orders\Actions;

use App\Domains\Inventory\Actions\ConsumeReservationOnDispatchAction;
use App\Domains\Orders\Enums\FulfillmentStatus;
use App\Domains\Orders\Enums\OrderStatus;
use App\Domains\Orders\Events\OrderDispatched;
use App\Domains\Orders\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

final class UpdateFulfillmentStatusAction
{
    public function __construct(
        private readonly ConsumeReservationOnDispatchAction $consumeReservation,
        private readonly RecordOrderTimelineEventAction $recordTimeline,
    ) {}

    public function execute(Order $order, FulfillmentStatus $nextStatus, ?User $actor = null): Order
    {
        $updated = DB::transaction(function () use ($order, $nextStatus, $actor): Order {
            $locked = Order::query()->lockForUpdate()->findOrFail($order->id);

            if ($locked->status !== OrderStatus::Accepted) {
                throw new InvalidArgumentException('Fulfillment can only progress for accepted orders.');
            }

            if (! $locked->fulfillment_status->canTransitionTo($nextStatus)) {
                throw new InvalidArgumentException(
                    "Invalid fulfillment transition from [{$locked->fulfillment_status->value}] to [{$nextStatus->value}]."
                );
            }

            $previous = $locked->fulfillment_status;
            $locked->update(['fulfillment_status' => $nextStatus]);

            if ($nextStatus === FulfillmentStatus::Fulfilled) {
                $this->consumeReservation->execute($locked, $actor);
            }

            $this->recordTimeline->execute(
                order: $locked,
                eventType: 'fulfillment.status_changed',
                summary: "Fulfillment changed from {$previous->value} to {$nextStatus->value}.",
                actor: $actor,
                metadata: ['previous' => $previous->value, 'next' => $nextStatus->value],
            );

            return $locked->refresh();
        });

        if ($nextStatus === FulfillmentStatus::Fulfilled) {
            DB::afterCommit(static function () use ($updated, $actor): void {
                OrderDispatched::dispatch($updated->id, $updated->organization_id, $actor?->id);
            });
        }

        return $updated;
    }
}
