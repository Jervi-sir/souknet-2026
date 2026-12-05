<?php

declare(strict_types=1);

namespace App\Domains\Delivery\Actions;

use App\Domains\Delivery\Drivers\DeliveryDriverResolver;
use App\Domains\Delivery\Enums\ShipmentStatus;
use App\Domains\Delivery\Exceptions\DeliveryProviderException;
use App\Domains\Delivery\Models\DeliveryAccount;
use App\Domains\Delivery\Models\DeliverySyncLog;
use App\Domains\Delivery\Models\Shipment;

/**
 * Account-centric carrier tracking synchronization with fault isolation,
 * auth-failure detection, and exponential rate-limit cooldown.
 */
final class SyncDeliveryAccountAction
{
    public function __construct(
        private readonly DeliveryDriverResolver $driverResolver,
        private readonly IngestTrackingEventsAction $ingestEvents,
    ) {}

    public function execute(DeliveryAccount $account): DeliverySyncLog
    {
        $startedAt = now()->utc();
        $account->loadMissing('company');

        $activeShipments = Shipment::query()
            ->where('delivery_account_id', $account->id)
            ->whereNotNull('tracking_number')
            ->whereNotIn('status', [
                ShipmentStatus::Delivered,
                ShipmentStatus::Returned,
                ShipmentStatus::Cancelled,
                ShipmentStatus::SubmissionFailed,
            ])
            ->get()
            ->keyBy('tracking_number');

        if ($activeShipments->isEmpty()) {
            $account->update([
                'last_synced_at' => $startedAt,
                'next_sync_at' => $startedAt->copy()->addMinutes($account->sync_interval_minutes),
                'sync_lock_until' => null,
            ]);

            return DeliverySyncLog::query()->create([
                'organization_id' => $account->organization_id,
                'delivery_account_id' => $account->id,
                'status' => 'success',
                'shipments_checked' => 0,
                'events_ingested' => 0,
                'started_at' => $startedAt,
                'finished_at' => now()->utc(),
            ]);
        }

        /** @var list<string> $trackingNumbers */
        $trackingNumbers = array_values(array_map('strval', $activeShipments->keys()->all()));
        $driver = $this->driverResolver->resolve($account);

        try {
            $eventsByTracking = $driver->fetchTrackingBatch($account, $trackingNumbers);
            $ingestedTotal = 0;

            foreach ($eventsByTracking as $tracking => $events) {
                $shipment = $activeShipments->get($tracking);
                if ($shipment === null) {
                    continue;
                }

                $ingestedTotal += $this->ingestEvents->execute($shipment, $driver, $events);
            }

            $finishedAt = now()->utc();

            $account->update([
                'credentials_valid' => true,
                'consecutive_failures' => 0,
                'last_error' => null,
                'last_synced_at' => $finishedAt,
                'next_sync_at' => $finishedAt->copy()->addMinutes($account->sync_interval_minutes),
                'sync_lock_until' => null,
            ]);

            return DeliverySyncLog::query()->create([
                'organization_id' => $account->organization_id,
                'delivery_account_id' => $account->id,
                'status' => 'success',
                'shipments_checked' => count($trackingNumbers),
                'events_ingested' => $ingestedTotal,
                'started_at' => $startedAt,
                'finished_at' => $finishedAt,
            ]);
        } catch (DeliveryProviderException $e) {
            $finishedAt = now()->utc();
            $failures = $account->consecutive_failures + 1;

            if ($e->category === 'auth_failed') {
                $account->update([
                    'credentials_valid' => false,
                    'consecutive_failures' => $failures,
                    'last_error' => $e->getMessage(),
                    'sync_lock_until' => null,
                ]);
            } else {
                $cooldownSeconds = $e->retryAfterSeconds ?? min(3600, 60 * (2 ** min(6, $failures)));
                $account->update([
                    'consecutive_failures' => $failures,
                    'last_error' => $e->getMessage(),
                    'next_sync_at' => $finishedAt->copy()->addSeconds($cooldownSeconds),
                    'sync_lock_until' => null,
                ]);
            }

            return DeliverySyncLog::query()->create([
                'organization_id' => $account->organization_id,
                'delivery_account_id' => $account->id,
                'status' => $e->category === 'auth_failed' ? 'auth_failed' : ($e->category === 'rate_limited' ? 'rate_limited' : 'failed'),
                'shipments_checked' => count($trackingNumbers),
                'events_ingested' => 0,
                'error_message' => $e->getMessage(),
                'started_at' => $startedAt,
                'finished_at' => $finishedAt,
            ]);
        }
    }
}
