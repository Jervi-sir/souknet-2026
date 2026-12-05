<?php

declare(strict_types=1);

namespace App\Domains\Products\Enums;

enum ProductStatus: string
{
    case Draft = 'draft';
    case Active = 'active';
    case Archived = 'archived';
}
