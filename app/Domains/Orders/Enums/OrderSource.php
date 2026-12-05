<?php

declare(strict_types=1);

namespace App\Domains\Orders\Enums;

enum OrderSource: string
{
    case Manual = 'manual';
    case Storefront = 'storefront';
    case LandingPage = 'landing_page';
    case Marketplace = 'marketplace';
    case Api = 'api';
}
