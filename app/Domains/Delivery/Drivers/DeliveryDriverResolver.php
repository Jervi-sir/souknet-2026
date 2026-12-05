<?php

declare(strict_types=1);

namespace App\Domains\Delivery\Drivers;

use App\Domains\Delivery\Exceptions\DeliveryProviderException;
use App\Domains\Delivery\Models\DeliveryAccount;

final class DeliveryDriverResolver
{
    public function resolve(DeliveryAccount $account): DeliveryProviderContract
    {
        $driverKey = $account->company->driver_key ?? '';

        return match ($driverKey) {
            'yalidine' => new YalidineDriver,
            'zr_express' => new ZrExpressDriver,
            default => throw DeliveryProviderException::unsupportedCapability("driver:{$driverKey}"),
        };
    }
}
