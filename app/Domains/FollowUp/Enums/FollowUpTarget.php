<?php

declare(strict_types=1);

namespace App\Domains\FollowUp\Enums;

enum FollowUpTarget: string
{
    case Customer = 'customer';
    case Carrier = 'carrier';
}
