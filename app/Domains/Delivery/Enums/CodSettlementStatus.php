<?php

declare(strict_types=1);

namespace App\Domains\Delivery\Enums;

enum CodSettlementStatus: string
{
    case NotApplicable = 'not_applicable';
    case Pending = 'pending';
    case HeldByCarrier = 'held_by_carrier';
    case Remitted = 'remitted';
    case Reconciled = 'reconciled';
    case Disputed = 'disputed';
}
