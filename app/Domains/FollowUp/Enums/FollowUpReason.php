<?php

declare(strict_types=1);

namespace App\Domains\FollowUp\Enums;

enum FollowUpReason: string
{
    case DeliveryFailed = 'delivery_failed';
    case Returning = 'returning';
    case CustomerUnreachable = 'customer_unreachable';
    case WrongAddress = 'wrong_address';
    case PickupDelay = 'pickup_delay';
    case StuckInTransit = 'stuck_in_transit';
    case MerchantRequest = 'merchant_request';

    public function label(): string
    {
        return match ($this) {
            self::DeliveryFailed => 'Delivery Failed',
            self::Returning => 'Return Initiated',
            self::CustomerUnreachable => 'Customer Unreachable',
            self::WrongAddress => 'Wrong Address',
            self::PickupDelay => 'Pickup Point Delay',
            self::StuckInTransit => 'Stuck in Transit',
            self::MerchantRequest => 'Merchant Request',
        };
    }
}
