<?php

declare(strict_types=1);

namespace App\Domains\Delivery\Enums;

enum DeliveryMethod: string
{
    case Home = 'home';
    case StopDesk = 'stop_desk';
}
