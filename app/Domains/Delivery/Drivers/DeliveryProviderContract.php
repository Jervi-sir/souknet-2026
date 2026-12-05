<?php

declare(strict_types=1);

namespace App\Domains\Delivery\Drivers;

use App\Domains\Delivery\Enums\ShipmentStatus;
use App\Domains\Delivery\Models\DeliveryAccount;
use App\Domains\Delivery\Models\Shipment;

interface DeliveryProviderContract
{
    /**
     * Explicit capabilities supported by this technical driver (BR-23).
     *
     * @return list<string>
     */
    public function supportedCapabilities(): array;

    public function validateCredentials(DeliveryAccount $account): bool;

    /**
     * Submits a shipment to the carrier and returns provider_reference + tracking_number.
     *
     * @return array{provider_reference: string, tracking_number: string, raw_status: string, raw_payload: array<string, mixed>}
     */
    public function createShipment(DeliveryAccount $account, Shipment $shipment): array;

    /**
     * Reconciles an ambiguous timeout by looking up a shipment by its deterministic order/idempotency reference (BR-24).
     *
     * @return array{provider_reference: string, tracking_number: string, raw_status: string, raw_payload: array<string, mixed>}|null
     */
    public function findShipmentByReference(DeliveryAccount $account, string $orderReference): ?array;

    /**
     * Fetches normalized tracking events for a batch of tracking numbers (account-centric sync).
     *
     * @param  list<string>  $trackingNumbers
     * @return array<string, list<array{
     *     provider_event_id: string|null,
     *     raw_status: string,
     *     description: string|null,
     *     location: string|null,
     *     provider_occurred_at: string|null,
     *     raw_payload: array<string, mixed>
     * }>>
     */
    public function fetchTrackingBatch(DeliveryAccount $account, array $trackingNumbers): array;

    /**
     * Maps a raw carrier status label to Souknet's normalized ShipmentStatus enum.
     */
    public function normalizeStatus(string $rawStatus): ShipmentStatus;
}
