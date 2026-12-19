<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Orders\Models\Order;
use App\Domains\Stores\Enums\StoreStatus;
use App\Domains\Stores\Models\LandingPage;
use App\Domains\Stores\Models\Store;
use App\Domains\Stores\Models\StorefrontDesign;
use App\Domains\Stores\Models\StoreProductPublication;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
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
                'logo_url' => $store->logoUrl(),
                'status' => $store->status->value,
                'is_published' => $store->is_published,
            ])
            ->all();

        return Inertia::render('dashboard/stores/index', [
            'stores' => $stores,
            'canCreate' => Gate::allows('create', Store::class),
        ]);
    }

    public function create(TenantContext $tenantContext): Response
    {
        $tenantContext->organizationOrFail();
        Gate::authorize('create', Store::class);

        return Inertia::render('dashboard/stores/create');
    }

    public function store(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('create', Store::class);

        /** @var array{
         *     name: string,
         *     subdomain: string,
         *     description?: string|null,
         *     support_phone?: string|null,
         *     is_published?: bool
         * } $validated
         */
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'subdomain' => ['required', 'string', 'alpha_dash:ascii', 'min:2', 'max:63', Rule::unique('stores', 'subdomain')],
            'description' => ['nullable', 'string', 'max:1000'],
            'support_phone' => ['nullable', 'string', 'max:32'],
            'is_published' => ['sometimes', 'boolean'],
            'logo' => ['nullable', 'image', 'max:2048'],
        ]);

        $slug = Str::slug($validated['name']);
        if ($slug === '' || Store::query()->where('organization_id', $organization->id)->where('slug', $slug)->exists()) {
            $slug = Str::lower($validated['subdomain']);
        }

        $logoPath = null;
        $logoFile = $request->file('logo');
        if ($logoFile instanceof UploadedFile) {
            $storedPath = $logoFile->store("stores/{$organization->id}", 'public');
            if ($storedPath !== false) {
                $logoPath = $storedPath;
            }
        }

        $store = Store::query()->create([
            'ulid' => (string) Str::ulid(),
            'organization_id' => $organization->id,
            'name' => trim($validated['name']),
            'slug' => $slug,
            'subdomain' => Str::lower(trim($validated['subdomain'])),
            'logo_path' => $logoPath,
            'description' => isset($validated['description']) && trim($validated['description']) !== ''
                ? trim($validated['description'])
                : null,
            'support_phone' => isset($validated['support_phone']) && trim($validated['support_phone']) !== ''
                ? trim($validated['support_phone'])
                : null,
            'status' => StoreStatus::Active,
            'is_published' => (bool) ($validated['is_published'] ?? false),
            'settings' => [],
        ]);

        $request->session()->put(TenantContext::STORE_SESSION_KEY, $store->id);

        if (
            $request->input('redirect_to') === 'getting-started'
            || str_contains((string) $request->headers->get('referer'), '/dashboard/getting-started')
        ) {
            return redirect()
                ->route('dashboard.getting-started')
                ->with('status', "Store \"{$store->name}\" created.");
        }

        return redirect()
            ->route('dashboard')
            ->with('status', "Store \"{$store->name}\" created.");
    }

    public function switch(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('viewAny', Store::class);

        /** @var array{store_ulid: string, enter_store?: bool} $validated */
        $validated = $request->validate([
            'store_ulid' => ['required', 'string'],
            'enter_store' => ['sometimes', 'boolean'],
        ]);

        $enterStore = (bool) ($validated['enter_store'] ?? false);

        if ($validated['store_ulid'] === 'all') {
            $request->session()->put(TenantContext::STORE_SESSION_KEY, 'all');

            return $enterStore
                ? redirect()->route('dashboard')->with('status', 'Switched to All Stores overview.')
                : back()->with('status', 'Switched to All Stores overview.');
        }

        $store = Store::query()
            ->where('organization_id', $organization->id)
            ->where('ulid', $validated['store_ulid'])
            ->first();

        abort_if($store === null, 404);

        $request->session()->put(TenantContext::STORE_SESSION_KEY, $store->id);

        return $enterStore
            ? redirect()->route('dashboard')->with('status', "Switched to store {$store->name}.")
            : back()->with('status', "Switched to store {$store->name}.");
    }

    public function settings(Request $request, Store $store, TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($store->organization_id === $organization->id, 404);
        Gate::authorize('update', $store);

        $request->session()->put(TenantContext::STORE_SESSION_KEY, $store->id);

        $ordersCount = Order::query()
            ->where('organization_id', $organization->id)
            ->where('store_id', $store->id)
            ->count();

        $designsCount = StorefrontDesign::query()
            ->where('store_id', $store->id)
            ->count();

        $landingPagesCount = LandingPage::query()
            ->where('organization_id', $organization->id)
            ->where('store_id', $store->id)
            ->count();

        return Inertia::render('dashboard/stores/settings', [
            'store' => [
                'ulid' => $store->ulid,
                'name' => $store->name,
                'slug' => $store->slug,
                'subdomain' => $store->subdomain,
                'logo_url' => $store->logoUrl(),
                'description' => $store->description ?? '',
                'support_phone' => $store->support_phone ?? '',
                'status' => $store->status->value,
                'is_published' => $store->is_published,
                'orders_count' => $ordersCount,
                'designs_count' => $designsCount,
                'landing_pages_count' => $landingPagesCount,
            ],
            'canDelete' => Gate::allows('delete', $store),
        ]);
    }

    public function update(Request $request, Store $store, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($store->organization_id === $organization->id, 404);
        Gate::authorize('update', $store);

        /** @var array{
         *     name: string,
         *     subdomain: string,
         *     description?: string|null,
         *     support_phone?: string|null,
         *     remove_logo?: bool
         * } $validated
         */
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'subdomain' => [
                'required',
                'string',
                'alpha_dash:ascii',
                'min:2',
                'max:63',
                Rule::unique('stores', 'subdomain')->ignore($store->id),
            ],
            'description' => ['nullable', 'string', 'max:1000'],
            'support_phone' => ['nullable', 'string', 'max:32'],
            'logo' => ['nullable', 'image', 'max:2048'],
            'remove_logo' => ['sometimes', 'boolean'],
        ]);

        $logoPath = $store->logo_path;
        $logoFile = $request->file('logo');
        if ($logoFile instanceof UploadedFile) {
            $storedPath = $logoFile->store("stores/{$organization->id}", 'public');
            if ($storedPath !== false) {
                if ($logoPath !== null && $logoPath !== '') {
                    Storage::disk('public')->delete($logoPath);
                }
                $logoPath = $storedPath;
            }
        } elseif (($validated['remove_logo'] ?? false) === true) {
            if ($logoPath !== null && $logoPath !== '') {
                Storage::disk('public')->delete($logoPath);
            }
            $logoPath = null;
        }

        $store->update([
            'name' => trim($validated['name']),
            'subdomain' => Str::lower(trim($validated['subdomain'])),
            'logo_path' => $logoPath,
            'description' => array_key_exists('description', $validated)
                ? ($validated['description'] !== null && trim($validated['description']) !== '' ? trim($validated['description']) : null)
                : $store->description,
            'support_phone' => array_key_exists('support_phone', $validated)
                ? ($validated['support_phone'] !== null && trim($validated['support_phone']) !== '' ? trim($validated['support_phone']) : null)
                : $store->support_phone,
        ]);

        return back()->with('status', 'Store settings updated.');
    }

    public function destroy(Request $request, Store $store, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($store->organization_id === $organization->id, 404);
        Gate::authorize('delete', $store);

        if ($store->status !== StoreStatus::Disabled) {
            return back()->withErrors([
                'delete' => 'Disable this store before permanently deleting it.',
            ]);
        }

        $hasOrders = Order::query()
            ->where('organization_id', $organization->id)
            ->where('store_id', $store->id)
            ->exists();

        if ($hasOrders) {
            return back()->withErrors([
                'delete' => 'This store has historical orders and cannot be permanently deleted. Disable the store instead to preserve order records.',
            ]);
        }

        $storeName = $store->name;

        DB::transaction(static function () use ($store, $organization): void {
            StorefrontDesign::query()->where('store_id', $store->id)->delete();
            StoreProductPublication::query()->where('store_id', $store->id)->delete();
            LandingPage::query()
                ->where('organization_id', $organization->id)
                ->where('store_id', $store->id)
                ->update(['store_id' => null]);

            $store->delete();
        });

        $nextStore = Store::query()
            ->where('organization_id', $organization->id)
            ->where('status', StoreStatus::Active)
            ->orderBy('id')
            ->first();

        if ($nextStore !== null) {
            $request->session()->put(TenantContext::STORE_SESSION_KEY, $nextStore->id);
        } else {
            $request->session()->forget(TenantContext::STORE_SESSION_KEY);
        }

        return redirect()
            ->route('dashboard.stores.index')
            ->with('status', "Store \"{$storeName}\" has been deleted.");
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
