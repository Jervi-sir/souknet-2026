<?php

declare(strict_types=1);

namespace App\Domains\Finance\Enums;

enum CodLedgerEntryType: string
{
    case CodHeld = 'cod_held';
    case CodRemitted = 'cod_remitted';
    case DeliveryFee = 'delivery_fee';
    case ReturnFee = 'return_fee';
    case Adjustment = 'adjustment';
}
