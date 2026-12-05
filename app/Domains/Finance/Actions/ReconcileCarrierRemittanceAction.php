<?php

declare(strict_types=1);

namespace App\Domains\Finance\Actions;

use App\Domains\Authorization\Support\AuditLogger;
use App\Domains\Delivery\Enums\CodSettlementStatus;
use App\Domains\Delivery\Models\DeliveryAccount;
use App\Domains\Delivery\Models\Shipment;
use App\Domains\Finance\Enums\CodLedgerEntryType;
use App\Domains\Finance\Enums\RemittanceStatus;
use App\Domains\Finance\Models\CarrierRemittance;
use App\Domains\Finance\Models\CodLedgerEntry;
use App\Domains\Orders\Enums\PaymentStatus;
use App\Domains\Orders\Models\Order;
use App\Domains\Organizations\Models\Organization;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;

/**
 * Transactional COD carrier remittance reconciliation using exact integer minor units (BR-26, BR-27).
 */
final class ReconcileCarrierRemittanceAction
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
    ) {}

    /**
     * @param  list<int>  $shipmentIds
     */
    public function execute(
        Organization $organization,
        DeliveryAccount $account,
        array $shipmentIds,
        int $carrierFeesMinor,
        int $receivedMinor,
        string $reference,
        ?string $notes = null,
        ?User $actor = null,
    ): CarrierRemittance {
        if ($account->organization_id !== $organization->id) {
            throw new InvalidArgumentException('Delivery account does not belong to this organization.');
        }

        if ($shipmentIds === []) {
            throw new InvalidArgumentException('Select at least one carrier-held shipment to reconcile.');
        }

        if ($carrierFeesMinor < 0 || $receivedMinor < 0) {
            throw new InvalidArgumentException('Carrier fees and received amounts must be non-negative.');
        }

        return DB::transaction(function () use (
            $organization,
            $account,
            $shipmentIds,
            $carrierFeesMinor,
            $receivedMinor,
            $reference,
            $notes,
            $actor,
        ): CarrierRemittance {
            $shipments = Shipment::query()
                ->where('organization_id', $organization->id)
                ->where('delivery_account_id', $account->id)
                ->whereIn('id', $shipmentIds)
                ->where('cod_settlement_status', CodSettlementStatus::HeldByCarrier)
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            if ($shipments->count() !== count(array_unique($shipmentIds))) {
                throw new InvalidArgumentException('One or more shipments are invalid, belong to another tenant, or are not held by carrier.');
            }

            $expectedGrossMinor = (int) $shipments->sum('cod_amount_minor');
            $expectedNetMinor = max(0, $expectedGrossMinor - $carrierFeesMinor);
            $discrepancyMinor = $receivedMinor - $expectedNetMinor;
            $status = $discrepancyMinor === 0 ? RemittanceStatus::Reconciled : RemittanceStatus::Disputed;

            $now = now()->utc();

            $remittance = CarrierRemittance::query()->create([
                'ulid' => (string) Str::ulid(),
                'organization_id' => $organization->id,
                'delivery_account_id' => $account->id,
                'reference' => trim($reference),
                'expected_gross_minor' => $expectedGrossMinor,
                'carrier_fees_minor' => $carrierFeesMinor,
                'expected_net_minor' => $expectedNetMinor,
                'received_minor' => $receivedMinor,
                'discrepancy_minor' => $discrepancyMinor,
                'currency_code' => $organization->default_currency_code,
                'status' => $status,
                'notes' => $notes,
                'reconciled_by' => $actor?->id,
                'reconciled_at' => $now,
            ]);

            $settlementStatus = $status === RemittanceStatus::Reconciled
                ? CodSettlementStatus::Reconciled
                : CodSettlementStatus::Disputed;

            foreach ($shipments as $shipment) {
                $shipment->update(['cod_settlement_status' => $settlementStatus]);

                if ($status === RemittanceStatus::Reconciled) {
                    Order::query()
                        ->whereKey($shipment->order_id)
                        ->update(['payment_status' => PaymentStatus::Paid]);
                }

                CodLedgerEntry::query()->create([
                    'organization_id' => $organization->id,
                    'order_id' => $shipment->order_id,
                    'shipment_id' => $shipment->id,
                    'carrier_remittance_id' => $remittance->id,
                    'entry_type' => CodLedgerEntryType::CodRemitted,
                    'amount_minor' => $shipment->cod_amount_minor,
                    'currency_code' => $shipment->currency_code,
                    'notes' => "Remittance {$remittance->reference} ({$status->value})",
                    'actor_id' => $actor?->id,
                    'created_at' => $now,
                ]);
            }

            if ($carrierFeesMinor > 0) {
                CodLedgerEntry::query()->create([
                    'organization_id' => $organization->id,
                    'carrier_remittance_id' => $remittance->id,
                    'entry_type' => CodLedgerEntryType::DeliveryFee,
                    'amount_minor' => -$carrierFeesMinor,
                    'currency_code' => $organization->default_currency_code,
                    'notes' => "Carrier fees deducted on remittance {$remittance->reference}",
                    'actor_id' => $actor?->id,
                    'created_at' => $now,
                ]);
            }

            $this->auditLogger->record(
                action: 'finance.remittance_reconciled',
                actor: $actor,
                organization: $organization,
                auditable: $remittance,
                metadata: [
                    'reference' => $remittance->reference,
                    'status' => $status->value,
                    'expected_net_minor' => $expectedNetMinor,
                    'received_minor' => $receivedMinor,
                    'discrepancy_minor' => $discrepancyMinor,
                    'shipments_count' => $shipments->count(),
                ],
            );

            return $remittance;
        });
    }
}
