<?php

declare(strict_types=1);

namespace App\Domains\FollowUp\Enums;

enum FollowUpMode: string
{
    case Disabled = 'disabled';
    case Merchant = 'merchant';
    case SouknetShared = 'souknet_shared';
}
