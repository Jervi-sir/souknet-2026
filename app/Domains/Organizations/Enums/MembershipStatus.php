<?php

declare(strict_types=1);

namespace App\Domains\Organizations\Enums;

enum MembershipStatus: string
{
    case Active = 'active';
    case Invited = 'invited';
    case Suspended = 'suspended';
}
