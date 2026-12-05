<?php

declare(strict_types=1);

namespace App\Domains\Orders\Enums;

enum FulfillmentStatus: string
{
    case Pending = 'pending';
    case Preparing = 'preparing';
    case Ready = 'ready';
    case Fulfilled = 'fulfilled';
    case Cancelled = 'cancelled';

    public function canTransitionTo(self $next): bool
    {
        return match ($this) {
            self::Pending => in_array($next, [self::Preparing, self::Ready, self::Fulfilled, self::Cancelled], true),
            self::Preparing => in_array($next, [self::Ready, self::Fulfilled, self::Cancelled], true),
            self::Ready => in_array($next, [self::Fulfilled, self::Cancelled], true),
            self::Fulfilled, self::Cancelled => false,
        };
    }
}
