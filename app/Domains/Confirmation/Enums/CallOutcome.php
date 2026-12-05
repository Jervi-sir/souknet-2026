<?php

declare(strict_types=1);

namespace App\Domains\Confirmation\Enums;

enum CallOutcome: string
{
    case Confirmed = 'confirmed';
    case CustomerCancelled = 'customer_cancelled';
    case InvalidOrder = 'invalid_order';
    case NoAnswer = 'no_answer';
    case Busy = 'busy';
    case Unreachable = 'unreachable';
    case IncorrectNumber = 'incorrect_number';
    case CallbackRequested = 'callback_requested';
    case Escalated = 'escalated';

    public function label(): string
    {
        return match ($this) {
            self::Confirmed => 'Confirmed',
            self::CustomerCancelled => 'Customer Cancelled',
            self::InvalidOrder => 'Invalid Order',
            self::NoAnswer => 'No Answer',
            self::Busy => 'Line Busy',
            self::Unreachable => 'Unreachable',
            self::IncorrectNumber => 'Incorrect Number',
            self::CallbackRequested => 'Callback Requested',
            self::Escalated => 'Escalated',
        };
    }

    public function isRetryableContactFailure(): bool
    {
        return in_array($this, [
            self::NoAnswer,
            self::Busy,
            self::Unreachable,
            self::IncorrectNumber,
        ], true);
    }
}
