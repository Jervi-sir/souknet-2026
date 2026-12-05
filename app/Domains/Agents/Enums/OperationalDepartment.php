<?php

declare(strict_types=1);

namespace App\Domains\Agents\Enums;

enum OperationalDepartment: string
{
    case Confirmation = 'confirmation';
    case Followup = 'followup';
}
