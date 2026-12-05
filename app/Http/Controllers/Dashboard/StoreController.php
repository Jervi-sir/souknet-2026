<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Stores\Enums\StoreStatus;
use App\Domains\Stores\Models\Store;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StoreController extends Controller
{
    public function index(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('viewAny', Store::class);

        $stores = Store::query()
            ->where('organization_id', $organization->id)
            ->orderByDesc('id')
            ->get()
            ->map(static fn (Store $store): array => [
                'ulid' => $store->ulid,
                'name' => $store->name,
                'slug' => $store->slug,
                'subdomain' => $store->subdomain,
                'status' => $store->status->value,
                'is_published' => $store->is_published,
            ])
            ->all();

        return Inertia::render('dashboard/stores/index', [
            'stores' => $stores,
            'canCreate' => Gate::allows('create', Store::class),
        ]);
    }

    public function store(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('create', Store::class);

        /** @var array{name: string, subdomain: string, is_published?: bool} $validated */
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'subdomain' => ['required', 'string', 'alpha_dash:ascii', 'min:2', 'max:63', Rule::unique('stores', 'subdomain')],
            'is_published' => ['sometimes', 'boolean'],
        ]);

        $slug = Str::slug($validated['name']);
        if ($slug === '' || Store::query()->where('organization_id', $organization->id)->where('slug', $slug)->exists()) {
            $slug = Str::lower($validated['subdomain']);
        }

        Store::query()->create([
            'ulid' => (string) Str::ulid(),
            'organization_id' => $organization->id,
            'name' => trim($validated['name']),
            'slug' => $slug,
            'subdomain' => Str::lower(trim($validated['subdomain'])),
            'status' => StoreStatus::Active,
            'is_published' => (bool) ($validated['is_published'] ?? false),
            'settings' => [],
        ]);

        return back()->with('status', 'Store created.');
    }

    public function toggleStatus(Store $store, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($store->organization_id === $organization->id, 404);
        Gate::authorize('update', $store);

        $nextStatus = $store->status === StoreStatus::Active
            ? StoreStatus::Disabled
            : StoreStatus::Active;

        $store->update([
            'status' => $nextStatus,
            'is_published' => $nextStatus === StoreStatus::Active ? $store->is_published : false,
        ]);

        return back()->with('status', "Store {$nextStatus->value}.");
    }

    public function togglePublish(Store $store, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($store->organization_id === $organization->id, 404);
        Gate::authorize('update', $store);

        abort_unless($store->status === StoreStatus::Active, 422, 'Enable the store before publishing.');

        $store->update(['is_published' => ! $store->is_published]);

        return back()->with('status', $store->is_published ? 'Storefront published.' : 'Storefront unpublished.');
    }
}
