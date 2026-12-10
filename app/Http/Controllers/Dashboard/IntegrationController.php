<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Inventory\Exceptions\InsufficientStockException;
use App\Domains\Products\Models\ProductVariant;
use App\Domains\Stores\Actions\ImportExternalOrderAction;
use App\Domains\Stores\Actions\SyncExternalOrdersAction;
use App\Domains\Stores\Enums\IntegrationPlatform;
use App\Domains\Stores\Models\Store;
use App\Domains\Stores\Models\StoreIntegration;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class IntegrationController extends Controller
{
    public function index(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        $store = $tenantContext->store();
        Gate::authorize('viewAny', Store::class);

        $query = StoreIntegration::query()
            ->with(['store:id,name', 'defaultVariant.product:id,name'])
            ->where('organization_id', $organization->id)
            ->orderByDesc('id');

        if ($store !== null) {
            $query->where('store_id', $store->id);
        }

        $integrations = $query->get()->map(static fn (StoreIntegration $integration): array => [
            'ulid' => $integration->ulid,
            'platform' => $integration->platform->value,
            'platform_label' => $integration->platform->label(),
            'name' => $integration->name,
            'store_name' => $integration->store?->name,
            'external_store_url' => $integration->external_store_url,
            'webhook_url' => route('webhooks.integrations.receive', $integration->ulid),
            'webhook_secret' => $integration->webhook_secret,
            'has_api_credentials' => $integration->api_key !== null && $integration->api_key !== '',
            'can_sync' => $integration->external_store_url !== null && $integration->external_store_url !== '',
            'default_variant_label' => $integration->defaultVariant !== null
                ? ($integration->defaultVariant->product->name ?? 'Product').($integration->defaultVariant->is_default ? '' : " — {$integration->defaultVariant->name}")
                : null,
            'is_active' => $integration->is_active,
            'auto_enqueue_confirmation' => $integration->auto_enqueue_confirmation,
            'orders_imported_count' => $integration->orders_imported_count,
            'last_synced_at' => $integration->last_synced_at?->toIso8601String(),
            'last_error' => $integration->last_error,
        ])->all();

        $variants = ProductVariant::query()
            ->with('product:id,name')
            ->where('organization_id', $organization->id)
            ->where('is_active', true)
            ->orderBy('id')
            ->get()
            ->map(static fn (ProductVariant $v): array => [
                'id' => $v->id,
                'label' => ($v->product->name ?? 'Product').($v->is_default ? '' : " — {$v->name}").($v->sku ? " ({$v->sku})" : ''),
            ])
            ->all();

        $platforms = array_map(
            static fn (IntegrationPlatform $p): array => [
                'value' => $p->value,
                'label' => $p->label(),
                'description' => $p->description(),
            ],
            IntegrationPlatform::cases(),
        );

        return Inertia::render('dashboard/integrations/index', [
            'integrations' => $integrations,
            'variants' => $variants,
            'platforms' => $platforms,
            'hasActiveStore' => $store !== null,
            'canManage' => Gate::allows('create', Store::class),
        ]);
    }

    public function store(
        Request $request,
        TenantContext $tenantContext,
        SyncExternalOrdersAction $syncOrders,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        $store = $tenantContext->store();
        Gate::authorize('create', Store::class);

        if ($store === null) {
            return back()->withErrors(['name' => 'Select a store first to connect an integration.']);
        }

        /** @var array{
         *     platform: string,
         *     name: string,
         *     external_store_url?: string|null,
         *     api_key?: string|null,
         *     api_secret?: string|null,
         *     default_product_variant_id?: int|null,
         *     auto_enqueue_confirmation?: bool,
         *     sync_on_create?: bool
         * } $validated
         */
        $validated = $request->validate([
            'platform' => ['required', 'string', Rule::in(array_map(static fn (IntegrationPlatform $p): string => $p->value, IntegrationPlatform::cases()))],
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'external_store_url' => ['nullable', 'url', 'max:255'],
            'api_key' => ['nullable', 'string', 'max:500'],
            'api_secret' => ['nullable', 'string', 'max:500'],
            'default_product_variant_id' => [
                'nullable',
                'integer',
                Rule::exists('product_variants', 'id')->where('organization_id', $organization->id),
            ],
            'auto_enqueue_confirmation' => ['sometimes', 'boolean'],
            'sync_on_create' => ['sometimes', 'boolean'],
        ]);

        $integration = StoreIntegration::query()->create([
            'organization_id' => $organization->id,
            'store_id' => $store->id,
            'platform' => IntegrationPlatform::from($validated['platform']),
            'name' => trim($validated['name']),
            'external_store_url' => $validated['external_store_url'] ?? null,
            'api_key' => isset($validated['api_key']) && trim($validated['api_key']) !== '' ? trim($validated['api_key']) : null,
            'api_secret' => isset($validated['api_secret']) && trim($validated['api_secret']) !== '' ? trim($validated['api_secret']) : null,
            'default_product_variant_id' => $validated['default_product_variant_id'] ?? null,
            'is_active' => true,
            'auto_enqueue_confirmation' => $validated['auto_enqueue_confirmation'] ?? true,
        ]);

        if (($validated['sync_on_create'] ?? false) === true && $integration->external_store_url !== null) {
            try {
                $summary = $syncOrders->execute($integration, $request->user());

                return back()->with(
                    'status',
                    "Integration connected. Initial sync: {$summary['imported']} imported, {$summary['deduplicated']} skipped, {$summary['failed']} failed.",
                );
            } catch (InvalidArgumentException $e) {
                return back()->with('status', "Integration connected, but initial sync failed: {$e->getMessage()}");
            }
        }

        return back()->with('status', 'Integration connected. Copy your webhook URL and secret below.');
    }

    public function sync(
        Request $request,
        StoreIntegration $integration,
        TenantContext $tenantContext,
        SyncExternalOrdersAction $syncOrders,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($integration->organization_id === $organization->id, 404);
        Gate::authorize('create', Store::class);

        try {
            $summary = $syncOrders->execute($integration, $request->user());
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['sync' => $e->getMessage()]);
        }

        return back()->with(
            'status',
            "Sync complete: {$summary['imported']} imported, {$summary['deduplicated']} already synced, {$summary['failed']} failed.",
        );
    }

    public function toggle(StoreIntegration $integration, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($integration->organization_id === $organization->id, 404);
        Gate::authorize('create', Store::class);

        $integration->update(['is_active' => ! $integration->is_active]);

        return back()->with('status', $integration->is_active ? 'Integration activated.' : 'Integration paused.');
    }

    public function regenerateSecret(StoreIntegration $integration, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($integration->organization_id === $organization->id, 404);
        Gate::authorize('create', Store::class);

        $integration->update(['webhook_secret' => 'sk_wh_'.Str::random(32)]);

        return back()->with('status', 'Webhook secret regenerated.');
    }

    public function testImport(
        Request $request,
        StoreIntegration $integration,
        TenantContext $tenantContext,
        ImportExternalOrderAction $importOrder,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($integration->organization_id === $organization->id, 404);
        Gate::authorize('create', Store::class);

        $fallbackVariant = $integration->defaultVariant
            ?? ProductVariant::query()
                ->where('organization_id', $organization->id)
                ->where('is_active', true)
                ->orderBy('id')
                ->first();

        if ($fallbackVariant === null) {
            return back()->withErrors(['test' => 'Create at least one active product first before testing order import.']);
        }

        $testPayload = [
            'external_reference' => 'TEST-'.strtoupper(Str::random(6)),
            'customer_name' => 'Amine Test Import',
            'customer_phone' => '0550998877',
            'wilaya_code' => '16',
            'delivery_address' => 'Hydra, Alger',
            'delivery_fee_dzd' => 400,
            'notes' => "Test import from {$integration->platform->label()} ({$integration->name})",
            'items' => [
                [
                    'product_variant_id' => $fallbackVariant->id,
                    'sku' => $fallbackVariant->sku,
                    'quantity' => 1,
                ],
            ],
        ];

        // Adapt test payload shape for Shopify / WooCommerce so the real platform normalizer runs.
        if ($integration->platform === IntegrationPlatform::Shopify) {
            $testPayload = [
                'id' => 'SHP-'.strtoupper(Str::random(6)),
                'shipping_address' => [
                    'first_name' => 'Amine',
                    'last_name' => 'Shopify',
                    'phone' => '0550998877',
                    'province' => 'Alger',
                    'address1' => 'Hydra, Alger',
                ],
                'shipping_lines' => [['price' => '400']],
                'note' => "Test import from {$integration->name}",
                'line_items' => [
                    ['sku' => $fallbackVariant->sku, 'quantity' => 1],
                ],
            ];
            if ($integration->default_product_variant_id === null) {
                $integration->default_product_variant_id = $fallbackVariant->id;
            }
        } elseif ($integration->platform === IntegrationPlatform::WooCommerce) {
            $testPayload = [
                'id' => 'WOO-'.strtoupper(Str::random(6)),
                'billing' => [
                    'first_name' => 'Amine',
                    'last_name' => 'WooCommerce',
                    'phone' => '0550998877',
                    'state' => 'Alger',
                    'address_1' => 'Hydra, Alger',
                ],
                'shipping_total' => '400',
                'customer_note' => "Test import from {$integration->name}",
                'line_items' => [
                    ['sku' => $fallbackVariant->sku, 'quantity' => 1],
                ],
            ];
            if ($integration->default_product_variant_id === null) {
                $integration->default_product_variant_id = $fallbackVariant->id;
            }
        }

        try {
            $result = $importOrder->execute($integration, $testPayload, $request->user());
        } catch (InsufficientStockException|InvalidArgumentException $e) {
            return back()->withErrors(['test' => $e->getMessage()]);
        }

        return back()->with('status', "Test order {$result['order']->reference} imported successfully.");
    }

    public function destroy(StoreIntegration $integration, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($integration->organization_id === $organization->id, 404);
        Gate::authorize('create', Store::class);

        $integration->delete();

        return back()->with('status', 'Integration removed.');
    }
}
