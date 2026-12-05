<?php

declare(strict_types=1);

namespace App\Domains\Orders\Actions;

use App\Domains\Orders\Models\Order;
use App\Domains\Orders\Models\OrderTimelineEvent;
use App\Models\User;

final class RecordOrderTimelineEventAction
{
    /**
     * @param  array<string, mixed>  $metadata
     */
    public function execute(
        Order $order,
        string $eventType,
        string $summary,
        ?User $actor = null,
        array $metadata = [],
    ): OrderTimelineEvent {
        return OrderTimelineEvent::query()->create([
            'organization_id' => $order->organization_id,
            'order_id' => $order->id,
            'actor_id' => $actor?->id,
            'event_type' => $eventType,
            'summary' => $summary,
            'metadata' => $metadata,
            'created_at' => now()->utc(),
        ]);
    }
}
