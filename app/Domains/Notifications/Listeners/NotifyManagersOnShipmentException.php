<?php

declare(strict_types=1);

namespace App\Domains\Notifications\Listeners;

use App\Domains\Delivery\Events\ShipmentStatusChanged;
use App\Domains\Delivery\Models\Shipment;
use App\Domains\Notifications\Notifications\OperationalAlertNotification;
use App\Domains\Orders\Enums\DeliveryStatus;
use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Enums\OrganizationRole;
use App\Domains\Organizations\Models\OrganizationMembership;
use Illuminate\Support\Facades\Notification;

final class NotifyManagersOnShipmentException
{
    public function handle(ShipmentStatusChanged $event): void
    {
        if (! in_array($event->newStatus, [
            DeliveryStatus::DeliveryFailed->value,
            DeliveryStatus::Returning->value,
            DeliveryStatus::Returned->value,
        ], true)) {
            return;
        }

        $shipment = Shipment::query()->find($event->shipmentId);
        if ($shipment === null) {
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

        $tracking = $shipment->tracking_number ?? $shipment->ulid;

        Notification::send(
            $recipients,
            new OperationalAlertNotification(
                category: 'delivery_exception',
                title: "Delivery Exception ({$event->newStatus})",
                message: "Shipment {$tracking} requires follow-up attention.",
                actionUrl: route('dashboard.followup.index'),
                organizationId: $event->organizationId,
            ),
        );
    }
}
