<?php

declare(strict_types=1);

namespace App\Domains\Finance\Enums;

enum RemittanceStatus: string
{
    case Reconciled = 'reconciled';
    case Disputed = 'disputed';
}
