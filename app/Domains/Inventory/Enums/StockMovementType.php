<?php

declare(strict_types=1);

namespace App\Domains\Inventory\Enums;

enum StockMovementType: string
{
    case Received = 'received';
    case Adjustment = 'adjustment';
    case Reserved = 'reserved';
    case ReservationReleased = 'reservation_released';
    case Dispatched = 'dispatched';
    case ReturnRestocked = 'return_restocked';
    case ReturnDamaged = 'return_damaged';
}
