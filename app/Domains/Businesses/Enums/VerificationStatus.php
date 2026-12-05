<?php

declare(strict_types=1);

namespace App\Domains\Businesses\Enums;

enum VerificationStatus: string
{
    case Unverified = 'unverified';
    case Pending = 'pending';
    case Verified = 'verified';
}
