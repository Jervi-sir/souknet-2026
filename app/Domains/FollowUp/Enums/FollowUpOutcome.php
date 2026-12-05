<?php

declare(strict_types=1);

namespace App\Domains\FollowUp\Enums;

enum FollowUpOutcome: string
{
    case RedeliveryScheduled = 'redelivery_scheduled';
    case AddressUpdated = 'address_updated';
    case PhoneUpdated = 'phone_updated';
    case CustomerConfirmedPickup = 'customer_confirmed_pickup';
    case ReturnConfirmed = 'return_confirmed';
    case NoAnswer = 'no_answer';
    case CallbackRequested = 'callback_requested';
    case Escalated = 'escalated';
    case Unresolved = 'unresolved';

    public function label(): string
    {
        return match ($this) {
            self::RedeliveryScheduled => 'Redelivery Scheduled',
            self::AddressUpdated => 'Address Updated',
            self::PhoneUpdated => 'Phone Updated',
            self::CustomerConfirmedPickup => 'Customer Confirmed Pickup',
            self::ReturnConfirmed => 'Return Confirmed',
            self::NoAnswer => 'No Answer',
            self::CallbackRequested => 'Callback Requested',
            self::Escalated => 'Escalated',
            self::Unresolved => 'Unresolved',
        };
    }

    public function resolvesCase(): bool
    {
        return in_array($this, [
            self::RedeliveryScheduled,
            self::AddressUpdated,
            self::PhoneUpdated,
            self::CustomerConfirmedPickup,
            self::ReturnConfirmed,
        ], true);
    }
}
