<?php

declare(strict_types=1);

namespace App\Domains\Delivery\Events;

use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

final class ShipmentStatusChanged
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public readonly int $shipmentId,
        public readonly int $orderId,
        public readonly int $organizationId,
        public readonly string $previousStatus,
        public readonly string $newStatus,
        public readonly string $rawStatus,
    ) {}
}
