<?php

declare(strict_types=1);

namespace App\Domains\Orders\Events;

use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

final class OrderConfirmed
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public readonly int $orderId,
        public readonly int $organizationId,
        public readonly ?int $actorId = null,
    ) {}
}
