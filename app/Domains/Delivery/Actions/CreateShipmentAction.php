<?php

declare(strict_types=1);

namespace App\Domains\Delivery\Actions;

use App\Domains\Delivery\Drivers\DeliveryDriverResolver;
use App\Domains\Delivery\Enums\CodSettlementStatus;
use App\Domains\Delivery\Enums\DeliveryMethod;
use App\Domains\Delivery\Enums\ShipmentStatus;
use App\Domains\Delivery\Exceptions\DeliveryProviderException;
use App\Domains\Delivery\Models\DeliveryAccount;
use App\Domains\Delivery\Models\Shipment;
use App\Domains\Orders\Actions\RecordOrderTimelineEventAction;
use App\Domains\Orders\Enums\DeliveryStatus;
use App\Domains\Orders\Enums\OrderStatus;
use App\Domains\Orders\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;

/**
 * Idempotent shipment submission with timeout reconciliation (BR-24).
 */
final class CreateShipmentAction
{
    public function __construct(
        private readonly DeliveryDriverResolver $driverResolver,
        private readonly RecordOrderTimelineEventAction $recordTimeline,
    ) {}

    public function execute(
        Order $order,
        DeliveryAccount $account,
        DeliveryMethod $deliveryMethod = DeliveryMethod::Home,
        ?string $idempotencyKey = null,
        ?User $actor = null,
    ): Shipment {
        if ($order->organization_id !== $account->organization_id) {
            throw new InvalidArgumentException('Delivery account does not belong to this organization.');
        }

        if (! $account->is_active || ! $account->credentials_valid) {
            throw new InvalidArgumentException('Selected delivery account is inactive or has invalid credentials.');
        }

        if ($order->status !== OrderStatus::Accepted) {
            throw new InvalidArgumentException('Only accepted orders can be submitted to a delivery carrier.');
        }

        $key = $idempotencyKey ?? "order:{$order->ulid}:acct:{$account->id}";

        $existing = Shipment::query()->where('idempotency_key', $key)->first();
        if ($existing !== null) {
            return $existing;
        }

        $shipment = DB::transaction(static function () use ($order, $account, $deliveryMethod, $key): Shipment {
            return Shipment::query()->create([
                'ulid' => (string) Str::ulid(),
                'organization_id' => $order->organization_id,
                'order_id' => $order->id,
                'delivery_account_id' => $account->id,
                'idempotency_key' => $key,
                'delivery_method' => $deliveryMethod,
                'status' => ShipmentStatus::PendingSubmission,
                'cod_amount_minor' => $order->total_minor,
                'delivery_fee_minor' => $order->delivery_fee_minor,
                'currency_code' => $order->currency_code,
                'cod_settlement_status' => CodSettlementStatus::Pending,
            ]);
        });

        $account->loadMissing('company');
        $shipment->loadMissing(['order.wilaya']);
        $driver = $this->driverResolver->resolve($account);

        try {
            $result = $driver->createShipment($account, $shipment);

            return $this->markSubmitted($shipment, $order, $result, $actor);
        } catch (DeliveryProviderException $e) {
            if ($e->category === 'timeout') {
                // Ambiguous timeout: reconcile with carrier by reference instead of blind retry (BR-24).
                try {
                    $reconciled = $driver->findShipmentByReference($account, $shipment->idempotency_key);
                    if ($reconciled !== null) {
                        return $this->markSubmitted($shipment, $order, $reconciled, $actor);
                    }
                } catch (DeliveryProviderException) {
                    // Reconciliation also failed; keep submission_uncertain for manual/background resolution.
                }

                $shipment->update([
                    'status' => ShipmentStatus::SubmissionUncertain,
                    'last_error' => $e->getMessage(),
                ]);

                return $shipment->refresh();
            }

            if ($e->category === 'auth_failed') {
                $account->update([
                    'credentials_valid' => false,
                    'last_error' => $e->getMessage(),
                ]);
            }

            $shipment->update([
                'status' => ShipmentStatus::SubmissionFailed,
                'last_error' => $e->getMessage(),
            ]);

            return $shipment->refresh();
        }
    }

    /**
     * @param  array{provider_reference: string, tracking_number: string, raw_status: string, raw_payload: array<string, mixed>}  $result
     */
    private function markSubmitted(Shipment $shipment, Order $order, array $result, ?User $actor): Shipment
    {
        return DB::transaction(function () use ($shipment, $order, $result, $actor): Shipment {
            $shipment->update([
                'provider_reference' => $result['provider_reference'],
                'tracking_number' => $result['tracking_number'],
                'status' => ShipmentStatus::Submitted,
                'raw_provider_status' => $result['raw_status'],
                'submitted_at' => now()->utc(),
                'last_error' => null,
                'provider_payload' => $result['raw_payload'],
            ]);

            $order->update(['delivery_status' => DeliveryStatus::Submitted]);

            $this->recordTimeline->execute(
                order: $order,
                eventType: 'delivery.shipment_created',
                summary: "Shipment submitted with tracking {$result['tracking_number']}.",
                actor: $actor,
                metadata: [
                    'shipment_ulid' => $shipment->ulid,
                    'tracking_number' => $result['tracking_number'],
                ],
            );

            return $shipment->refresh();
        });
    }
}
