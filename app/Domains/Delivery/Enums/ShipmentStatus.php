<?php

declare(strict_types=1);

namespace App\Domains\Delivery\Enums;

enum ShipmentStatus: string
{
    case PendingSubmission = 'pending_submission';
    case SubmissionUncertain = 'submission_uncertain';
    case SubmissionFailed = 'submission_failed';
    case Submitted = 'submitted';
    case PickedUp = 'picked_up';
    case InTransit = 'in_transit';
    case OutForDelivery = 'out_for_delivery';
    case AvailableAtPickupPoint = 'available_at_pickup_point';
    case DeliveryFailed = 'delivery_failed';
    case Returning = 'returning';
    case Returned = 'returned';
    case Delivered = 'delivered';
    case Cancelled = 'cancelled';

    /**
     * Progression rank used for monotonic non-regression (BR-25).
     */
    public function progressionRank(): int
    {
        return match ($this) {
            self::PendingSubmission, self::SubmissionUncertain, self::SubmissionFailed => 0,
            self::Submitted => 10,
            self::PickedUp => 20,
            self::InTransit => 30,
            self::OutForDelivery, self::AvailableAtPickupPoint => 40,
            self::DeliveryFailed => 45,
            self::Returning => 50,
            self::Delivered, self::Returned, self::Cancelled => 100,
        };
    }

    public function isTerminal(): bool
    {
        return in_array($this, [self::Delivered, self::Returned, self::Cancelled], true);
    }

    public function canTransitionTo(self $next): bool
    {
        if ($this->isTerminal()) {
            return false;
        }

        if ($this === $next) {
            return false;
        }

        // Allow redelivery attempt after a delivery failure (delivery_failed -> out_for_delivery)
        if ($this === self::DeliveryFailed && in_array($next, [self::OutForDelivery, self::AvailableAtPickupPoint], true)) {
            return true;
        }

        return $next->progressionRank() >= $this->progressionRank();
    }
}
