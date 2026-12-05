<?php

declare(strict_types=1);

namespace App\Domains\Confirmation\Enums;

enum ConfirmationMode: string
{
    case None = 'none';
    case Merchant = 'merchant';
    case SouknetShared = 'souknet_shared';
}
