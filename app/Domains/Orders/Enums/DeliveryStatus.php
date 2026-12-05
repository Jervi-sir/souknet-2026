<?php

declare(strict_types=1);

namespace App\Domains\Orders\Enums;

enum DeliveryStatus: string
{
    case Unassigned = 'unassigned';
    case PendingSubmission = 'pending_submission';
    case Submitted = 'submitted';
    case PickedUp = 'picked_up';
    case InTransit = 'in_transit';
    case OutForDelivery = 'out_for_delivery';
    case AvailableAtPickupPoint = 'available_at_pickup_point';
    case Delivered = 'delivered';
    case DeliveryFailed = 'delivery_failed';
    case Returning = 'returning';
    case Returned = 'returned';
    case Cancelled = 'cancelled';
}
