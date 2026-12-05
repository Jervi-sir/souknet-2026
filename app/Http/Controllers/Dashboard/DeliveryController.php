<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Delivery\Actions\CreateShipmentAction;
use App\Domains\Delivery\Actions\SyncDeliveryAccountAction;
use App\Domains\Delivery\Enums\DeliveryMethod;
use App\Domains\Delivery\Models\DeliveryAccount;
use App\Domains\Delivery\Models\DeliveryCompany;
use App\Domains\Delivery\Models\Shipment;
use App\Domains\Orders\Enums\OrderStatus;
use App\Domains\Orders\Models\Order;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class DeliveryController extends Controller
{
    public function index(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('viewAccounts', DeliveryAccount::class);

        $companies = DeliveryCompany::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'code', 'name', 'capabilities'])
            ->map(static fn (DeliveryCompany $c): array => [
                'id' => $c->id,
                'code' => $c->code,
                'name' => $c->name,
                'capabilities' => $c->capabilities,
            ])
            ->all();

        // Credentials are intentionally excluded (never sent to frontend).
        $accounts = DeliveryAccount::query()
            ->with('company:id,code,name')
            ->where('organization_id', $organization->id)
            ->orderByDesc('id')
            ->get()
            ->map(static fn (DeliveryAccount $a): array => [
                'ulid' => $a->ulid,
                'label' => $a->label,
                'company_name' => $a->company->name ?? '',
                'is_active' => $a->is_active,
                'credentials_valid' => $a->credentials_valid,
                'sync_interval_minutes' => $a->sync_interval_minutes,
                'last_synced_at' => $a->last_synced_at?->toIso8601String(),
                'consecutive_failures' => $a->consecutive_failures,
                'last_error' => $a->last_error,
            ])
            ->all();

        $shipments = Shipment::query()
            ->with(['order:id,ulid,reference,customer_name', 'deliveryAccount:id,label'])
            ->where('organization_id', $organization->id)
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(static fn (Shipment $s): array => [
                'ulid' => $s->ulid,
                'order_ulid' => $s->order->ulid ?? '',
                'order_reference' => $s->order->reference ?? '',
                'customer_name' => $s->order->customer_name ?? '',
                'account_label' => $s->deliveryAccount->label ?? '',
                'tracking_number' => $s->tracking_number,
                'delivery_method' => $s->delivery_method->value,
                'status' => $s->status->value,
                'raw_provider_status' => $s->raw_provider_status,
                'cod_amount_minor' => $s->cod_amount_minor,
                'currency_code' => $s->currency_code,
                'cod_settlement_status' => $s->cod_settlement_status->value,
                'last_error' => $s->last_error,
            ])
            ->all();

        $readyOrders = Order::query()
            ->where('organization_id', $organization->id)
            ->where('status', OrderStatus::Accepted)
            ->orderByDesc('id')
            ->limit(50)
            ->get(['ulid', 'reference', 'customer_name', 'total_minor', 'currency_code'])
            ->map(static fn (Order $o): array => [
                'ulid' => $o->ulid,
                'label' => "{$o->reference} — {$o->customer_name}",
            ])
            ->all();

        return Inertia::render('dashboard/delivery/index', [
            'companies' => $companies,
            'accounts' => $accounts,
            'shipments' => $shipments,
            'readyOrders' => $readyOrders,
            'canManageAccounts' => Gate::allows('manageAccounts', DeliveryAccount::class),
        ]);
    }

    public function storeAccount(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('manageAccounts', DeliveryAccount::class);

        /** @var array{
         *     delivery_company_id: int,
         *     label: string,
         *     api_id?: string|null,
         *     api_token: string,
         *     api_key?: string|null,
         *     sync_interval_minutes?: int
         * } $validated
         */
        $validated = $request->validate([
            'delivery_company_id' => ['required', 'integer', 'exists:delivery_companies,id'],
            'label' => ['required', 'string', 'min:2', 'max:120'],
            'api_id' => ['nullable', 'string', 'max:255'],
            'api_token' => ['required', 'string', 'min:2', 'max:500'],
            'api_key' => ['nullable', 'string', 'max:500'],
            'sync_interval_minutes' => ['sometimes', 'integer', 'min:5', 'max:120'],
        ]);

        DeliveryAccount::query()->create([
            'ulid' => (string) Str::ulid(),
            'organization_id' => $organization->id,
            'delivery_company_id' => $validated['delivery_company_id'],
            'label' => trim($validated['label']),
            'credentials' => array_filter([
                'api_id' => $validated['api_id'] ?? null,
                'api_token' => $validated['api_token'],
                'api_key' => $validated['api_key'] ?? null,
            ], static fn (?string $v): bool => $v !== null && $v !== ''),
            'is_active' => true,
            'credentials_valid' => true,
            'sync_interval_minutes' => $validated['sync_interval_minutes'] ?? 15,
            'next_sync_at' => now()->utc(),
        ]);

        return back()->with('status', 'Delivery account connected (credentials encrypted).');
    }

    public function createShipment(
        Request $request,
        TenantContext $tenantContext,
        CreateShipmentAction $createShipment,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();

        /** @var array{order_ulid: string, delivery_account_ulid: string, delivery_method: string} $validated */
        $validated = $request->validate([
            'order_ulid' => ['required', 'string', 'size:26'],
            'delivery_account_ulid' => ['required', 'string', 'size:26'],
            'delivery_method' => ['required', 'string', Rule::in(array_map(static fn (DeliveryMethod $m): string => $m->value, DeliveryMethod::cases()))],
        ]);

        $order = Order::query()
            ->where('organization_id', $organization->id)
            ->where('ulid', $validated['order_ulid'])
            ->firstOrFail();

        $account = DeliveryAccount::query()
            ->where('organization_id', $organization->id)
            ->where('ulid', $validated['delivery_account_ulid'])
            ->firstOrFail();

        Gate::authorize('createShipment', $account);

        try {
            $shipment = $createShipment->execute(
                order: $order,
                account: $account,
                deliveryMethod: DeliveryMethod::from($validated['delivery_method']),
                actor: $request->user(),
            );
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['order_ulid' => $e->getMessage()]);
        }

        return back()->with('status', "Shipment status: {$shipment->status->value}.");
    }

    public function syncAccount(
        DeliveryAccount $account,
        TenantContext $tenantContext,
        SyncDeliveryAccountAction $syncAccount,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($account->organization_id === $organization->id, 404);
        Gate::authorize('syncTracking', $account);

        $log = $syncAccount->execute($account);

        return back()->with('status', "Sync {$log->status}: checked {$log->shipments_checked} shipment(s), ingested {$log->events_ingested} event(s).");
    }
}
