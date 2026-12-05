<?php

declare(strict_types=1);

namespace App\Domains\Delivery\Actions;

use App\Domains\Delivery\Drivers\DeliveryProviderContract;
use App\Domains\Delivery\Enums\CodSettlementStatus;
use App\Domains\Delivery\Enums\ShipmentStatus;
use App\Domains\Delivery\Events\ShipmentStatusChanged;
use App\Domains\Delivery\Models\Shipment;
use App\Domains\Delivery\Models\ShipmentTrackingEvent;
use App\Domains\Orders\Actions\RecordOrderTimelineEventAction;
use App\Domains\Orders\Enums\DeliveryStatus;
use App\Domains\Orders\Enums\OrderStatus;
use App\Domains\Orders\Models\Order;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Deduplicates and normalizes raw carrier tracking events, enforcing monotonic non-regression (BR-25)
 * and honest COD settlement state (delivered -> held_by_carrier, BR-27).
 */
final class IngestTrackingEventsAction
{
    public function __construct(
        private readonly RecordOrderTimelineEventAction $recordTimeline,
    ) {}

    /**
     * @param  list<array{
     *     provider_event_id: string|null,
     *     raw_status: string,
     *     description: string|null,
     *     location: string|null,
     *     provider_occurred_at: string|null,
     *     raw_payload: array<string, mixed>
     * }>  $rawEvents
     * @return int Number of newly ingested tracking events
     */
    public function execute(Shipment $shipment, DeliveryProviderContract $driver, array $rawEvents): int
    {
        if ($rawEvents === []) {
            return 0;
        }

        $now = now()->utc();
        $ingestedCount = 0;

        /** @var list<array{previous: string, next: string, raw: string}> $transitionsToEmit */
        $transitionsToEmit = [];

        DB::transaction(function () use ($shipment, $driver, $rawEvents, $now, &$ingestedCount, &$transitionsToEmit): void {
            $lockedShipment = Shipment::query()->lockForUpdate()->findOrFail($shipment->id);

            foreach ($rawEvents as $event) {
                $normalizedStatus = $driver->normalizeStatus($event['raw_status']);
                $eventHash = hash('sha256', implode('|', [
                    $event['provider_event_id'] ?? '',
                    $event['raw_status'],
                    $event['location'] ?? '',
                    $event['provider_occurred_at'] ?? '',
                ]));

                $occurredAt = null;
                if ($event['provider_occurred_at'] !== null && trim($event['provider_occurred_at']) !== '') {
                    try {
                        $occurredAt = Carbon::parse($event['provider_occurred_at'])->utc();
                    } catch (\Throwable) {
                        $occurredAt = null;
                    }
                }

                $inserted = ShipmentTrackingEvent::query()->insertOrIgnore([[
                    'organization_id' => $lockedShipment->organization_id,
                    'shipment_id' => $lockedShipment->id,
                    'provider_event_hash' => $eventHash,
                    'provider_event_id' => $event['provider_event_id'],
                    'raw_status' => $event['raw_status'],
                    'normalized_status' => $normalizedStatus->value,
                    'description' => $event['description'],
                    'location' => $event['location'],
                    'provider_occurred_at' => $occurredAt,
                    'received_at' => $now,
                    'raw_payload' => json_encode($event['raw_payload'], JSON_THROW_ON_ERROR),
                ]]);

                if ($inserted === 0) {
                    continue;
                }

                $ingestedCount++;

                // Monotonic progression check: out-of-order or repeated hub scans never regress status (BR-25).
                if (! $lockedShipment->status->canTransitionTo($normalizedStatus)) {
                    continue;
                }

                $previousStatus = $lockedShipment->status;
                $updates = [
                    'status' => $normalizedStatus,
                    'raw_provider_status' => $event['raw_status'],
                    'last_synced_at' => $now,
                ];

                if ($normalizedStatus === ShipmentStatus::Delivered) {
                    $updates['delivered_at'] = $occurredAt ?? $now;
                    // Delivered != Remitted: funds are now held by carrier awaiting remittance (BR-27).
                    $updates['cod_settlement_status'] = CodSettlementStatus::HeldByCarrier;
                }

                $lockedShipment->update($updates);

                $order = Order::query()->lockForUpdate()->find($lockedShipment->order_id);
                if ($order !== null) {
                    $orderDeliveryStatus = DeliveryStatus::tryFrom($normalizedStatus->value) ?? $order->delivery_status;
                    $orderUpdates = ['delivery_status' => $orderDeliveryStatus];

                    if ($normalizedStatus === ShipmentStatus::Delivered && $order->status === OrderStatus::Accepted) {
                        $orderUpdates['status'] = OrderStatus::Completed;
                    }

                    $order->update($orderUpdates);

                    $this->recordTimeline->execute(
                        order: $order,
                        eventType: 'delivery.status_changed',
                        summary: "Shipment status updated to {$normalizedStatus->value} ({$event['raw_status']}).",
                        metadata: [
                            'shipment_ulid' => $lockedShipment->ulid,
                            'previous_status' => $previousStatus->value,
                            'new_status' => $normalizedStatus->value,
                            'location' => $event['location'],
                        ],
                    );
                }

                $transitionsToEmit[] = [
                    'previous' => $previousStatus->value,
                    'next' => $normalizedStatus->value,
                    'raw' => $event['raw_status'],
                ];
            }
        });

        if ($transitionsToEmit !== []) {
            DB::afterCommit(static function () use ($shipment, $transitionsToEmit): void {
                foreach ($transitionsToEmit as $transition) {
                    ShipmentStatusChanged::dispatch(
                        $shipment->id,
                        $shipment->order_id,
                        $shipment->organization_id,
                        $transition['previous'],
                        $transition['next'],
                        $transition['raw'],
                    );
                }
            });
        }

        return $ingestedCount;
    }
}
