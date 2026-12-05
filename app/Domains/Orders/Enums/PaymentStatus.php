<?php

declare(strict_types=1);

namespace App\Domains\Orders\Enums;

enum PaymentStatus: string
{
    case Unpaid = 'unpaid';
    case Collected = 'collected';
    case PartiallyPaid = 'partially_paid';
    case Paid = 'paid';
    case Refunded = 'refunded';
}
