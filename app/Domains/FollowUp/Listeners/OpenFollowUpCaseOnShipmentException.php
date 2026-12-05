<?php

declare(strict_types=1);

namespace App\Domains\FollowUp\Listeners;

use App\Domains\Delivery\Enums\ShipmentStatus;
use App\Domains\Delivery\Events\ShipmentStatusChanged;
use App\Domains\FollowUp\Actions\OpenFollowUpCaseAction;
use App\Domains\FollowUp\Enums\FollowUpReason;
use App\Domains\Orders\Models\Order;

/**
 * Automatically opens a FollowUpCase on carrier delivery exceptions (UD-08).
 */
final class OpenFollowUpCaseOnShipmentException
{
    public function __construct(
        private readonly OpenFollowUpCaseAction $openCase,
    ) {}

    public function handle(ShipmentStatusChanged $event): void
    {
        $reason = match ($event->newStatus) {
            ShipmentStatus::DeliveryFailed->value => FollowUpReason::DeliveryFailed,
            ShipmentStatus::Returning->value => FollowUpReason::Returning,
            default => null,
        };

        if ($reason === null) {
            return;
        }

        $order = Order::query()->find($event->orderId);
        if ($order === null) {
            return;
        }

        $this->openCase->execute($order, $reason, $event->shipmentId);
    }
}
