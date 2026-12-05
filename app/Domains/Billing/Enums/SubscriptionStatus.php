<?php

declare(strict_types=1);

namespace App\Domains\Billing\Enums;

enum SubscriptionStatus: string
{
    case Trialing = 'trialing';
    case Active = 'active';
    case PastDue = 'past_due';
    case GracePeriod = 'grace_period';
    case Expired = 'expired';
    case Cancelled = 'cancelled';

    public function grantsEntitlements(): bool
    {
        return in_array($this, [self::Trialing, self::Active, self::GracePeriod], true);
    }
}
