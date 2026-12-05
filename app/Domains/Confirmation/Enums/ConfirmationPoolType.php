<?php

declare(strict_types=1);

namespace App\Domains\Confirmation\Enums;

enum ConfirmationPoolType: string
{
    case Merchant = 'merchant';
    case SouknetShared = 'souknet_shared';
}
