<?php

declare(strict_types=1);

namespace App\Domains\Stores\Enums;

enum StoreStatus: string
{
    case Active = 'active';
    case Disabled = 'disabled';
}
