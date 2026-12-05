<?php

declare(strict_types=1);

namespace App\Domains\Inventory\Enums;

enum StockReservationStatus: string
{
    case Active = 'active';
    case Consumed = 'consumed';
    case Released = 'released';
    case Expired = 'expired';
}
