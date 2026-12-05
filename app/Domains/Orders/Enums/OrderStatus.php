<?php

declare(strict_types=1);

namespace App\Domains\Orders\Enums;

enum OrderStatus: string
{
    case Pending = 'pending';
    case Accepted = 'accepted';
    case Cancelled = 'cancelled';
    case Completed = 'completed';

    public function isTerminal(): bool
    {
        return $this === self::Cancelled || $this === self::Completed;
    }
}
