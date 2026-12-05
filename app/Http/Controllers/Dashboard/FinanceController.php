<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Delivery\Enums\CodSettlementStatus;
use App\Domains\Delivery\Models\DeliveryAccount;
use App\Domains\Delivery\Models\Shipment;
use App\Domains\Finance\Actions\ReconcileCarrierRemittanceAction;
use App\Domains\Finance\Models\CarrierRemittance;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class FinanceController extends Controller
{
    public function index(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        $user = $requestUser = request()->user();
        abort_unless($user !== null && $user->hasOrganizationPermission($organization, 'finance.view_reports'), 403);

        $heldShipments = Shipment::query()
            ->with(['order:id,reference,customer_name', 'deliveryAccount:id,ulid,label'])
            ->where('organization_id', $organization->id)
            ->where('cod_settlement_status', CodSettlementStatus::HeldByCarrier)
            ->orderByDesc('delivered_at')
            ->limit(100)
            ->get()
            ->map(static fn (Shipment $s): array => [
                'id' => $s->id,
                'ulid' => $s->ulid,
                'order_reference' => $s->order->reference ?? '',
                'customer_name' => $s->order->customer_name ?? '',
                'tracking_number' => $s->tracking_number,
                'account_ulid' => $s->deliveryAccount->ulid ?? '',
                'account_label' => $s->deliveryAccount->label ?? '',
                'cod_amount_minor' => $s->cod_amount_minor,
                'currency_code' => $s->currency_code,
            ])
            ->all();

        $remittances = CarrierRemittance::query()
            ->with('deliveryAccount:id,label')
            ->where('organization_id', $organization->id)
            ->orderByDesc('id')
            ->limit(50)
            ->get()
            ->map(static fn (CarrierRemittance $r): array => [
                'ulid' => $r->ulid,
                'reference' => $r->reference,
                'account_label' => $r->deliveryAccount->label ?? '',
                'expected_gross_minor' => $r->expected_gross_minor,
                'carrier_fees_minor' => $r->carrier_fees_minor,
                'expected_net_minor' => $r->expected_net_minor,
                'received_minor' => $r->received_minor,
                'discrepancy_minor' => $r->discrepancy_minor,
                'currency_code' => $r->currency_code,
                'status' => $r->status->value,
                'reconciled_at' => $r->reconciled_at->toIso8601String(),
            ])
            ->all();

        $accounts = DeliveryAccount::query()
            ->where('organization_id', $organization->id)
            ->orderBy('label')
            ->get(['ulid', 'label'])
            ->map(static fn (DeliveryAccount $a): array => ['ulid' => $a->ulid, 'label' => $a->label])
            ->all();

        $summary = [
            'held_by_carrier_minor' => (int) Shipment::query()
                ->where('organization_id', $organization->id)
                ->where('cod_settlement_status', CodSettlementStatus::HeldByCarrier)
                ->sum('cod_amount_minor'),
            'reconciled_minor' => (int) CarrierRemittance::query()
                ->where('organization_id', $organization->id)
                ->sum('received_minor'),
            'discrepancy_minor' => (int) CarrierRemittance::query()
                ->where('organization_id', $organization->id)
                ->sum('discrepancy_minor'),
            'currency_code' => $organization->default_currency_code,
        ];

        return Inertia::render('dashboard/finance/index', [
            'summary' => $summary,
            'heldShipments' => $heldShipments,
            'remittances' => $remittances,
            'accounts' => $accounts,
            'canReconcile' => $requestUser !== null && $requestUser->hasOrganizationPermission($organization, 'finance.reconcile_cod'),
        ]);
    }

    public function reconcile(
        Request $request,
        TenantContext $tenantContext,
        ReconcileCarrierRemittanceAction $reconcile,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        $user = $request->user();
        abort_unless($user !== null && $user->hasOrganizationPermission($organization, 'finance.reconcile_cod'), 403);

        /** @var array{
         *     delivery_account_ulid: string,
         *     reference: string,
         *     shipment_ids: list<int>,
         *     carrier_fees_minor: int,
         *     received_minor: int,
         *     notes?: string|null
         * } $validated
         */
        $validated = $request->validate([
            'delivery_account_ulid' => ['required', 'string', 'size:26'],
            'reference' => ['required', 'string', 'min:2', 'max:80'],
            'shipment_ids' => ['required', 'array', 'min:1'],
            'shipment_ids.*' => ['integer'],
            'carrier_fees_minor' => ['required', 'integer', 'min:0'],
            'received_minor' => ['required', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $account = DeliveryAccount::query()
            ->where('organization_id', $organization->id)
            ->where('ulid', $validated['delivery_account_ulid'])
            ->firstOrFail();

        try {
            $remittance = $reconcile->execute(
                organization: $organization,
                account: $account,
                shipmentIds: $validated['shipment_ids'],
                carrierFeesMinor: $validated['carrier_fees_minor'],
                receivedMinor: $validated['received_minor'],
                reference: $validated['reference'],
                notes: $validated['notes'] ?? null,
                actor: $user,
            );
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['shipment_ids' => $e->getMessage()]);
        }

        return back()->with('status', "Remittance {$remittance->reference} recorded ({$remittance->status->value}).");
    }
}
