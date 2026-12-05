<?php

declare(strict_types=1);

namespace App\Domains\Notifications\Listeners;

use App\Domains\Notifications\Notifications\OperationalAlertNotification;
use App\Domains\Orders\Events\OrderCreated;
use App\Domains\Orders\Models\Order;
use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Enums\OrganizationRole;
use App\Domains\Organizations\Models\OrganizationMembership;
use Illuminate\Support\Facades\Notification;

final class NotifyManagersOnOrderCreated
{
    public function handle(OrderCreated $event): void
    {
        $order = Order::query()->find($event->orderId);
        if ($order === null) {
            return;
        }

        $recipients = OrganizationMembership::query()
            ->with('user')
            ->where('organization_id', $event->organizationId)
            ->where('status', MembershipStatus::Active)
            ->whereIn('role', [
                OrganizationRole::Owner,
                OrganizationRole::Admin,
                OrganizationRole::StoreManager,
            ])
            ->get()
            ->pluck('user')
            ->filter()
            ->values();

        if ($recipients->isEmpty()) {
            return;
        }

        Notification::send(
            $recipients,
            new OperationalAlertNotification(
                category: 'order_created',
                title: "New COD Order {$order->reference}",
                message: "{$order->customer_name} placed an order via {$event->source}.",
                actionUrl: route('dashboard.orders.show', $order->ulid),
                organizationId: $event->organizationId,
            ),
        );
    }
}
