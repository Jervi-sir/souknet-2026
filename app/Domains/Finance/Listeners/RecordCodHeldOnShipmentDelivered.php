<?php

declare(strict_types=1);

namespace App\Domains\Finance\Listeners;

use App\Domains\Delivery\Enums\ShipmentStatus;
use App\Domains\Delivery\Events\ShipmentStatusChanged;
use App\Domains\Delivery\Models\Shipment;
use App\Domains\Finance\Enums\CodLedgerEntryType;
use App\Domains\Finance\Models\CodLedgerEntry;

/**
 * Idempotently appends a `cod_held` ledger entry when a COD shipment is delivered (BR-27).
 */
final class RecordCodHeldOnShipmentDelivered
{
    public function handle(ShipmentStatusChanged $event): void
    {
        if ($event->newStatus !== ShipmentStatus::Delivered->value) {
            return;
        }

        $shipment = Shipment::query()->find($event->shipmentId);
        if ($shipment === null || $shipment->cod_amount_minor <= 0) {
            return;
        }

        CodLedgerEntry::query()->insertOrIgnore([[
            'organization_id' => $shipment->organization_id,
            'order_id' => $shipment->order_id,
            'shipment_id' => $shipment->id,
            'entry_type' => CodLedgerEntryType::CodHeld->value,
            'amount_minor' => $shipment->cod_amount_minor,
            'currency_code' => $shipment->currency_code,
            'notes' => "COD collected by carrier for tracking {$shipment->tracking_number}",
            'created_at' => now()->utc(),
        ]]);
    }
}
