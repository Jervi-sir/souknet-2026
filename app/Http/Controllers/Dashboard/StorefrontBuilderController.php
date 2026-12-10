<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Products\Enums\ProductStatus;
use App\Domains\Products\Models\Product;
use App\Domains\Stores\Models\Store;
use App\Domains\Stores\Models\StorefrontDesign;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Multi-variant Storefront Builder with live preview & traffic/conversion comparison per design.
 */
class StorefrontBuilderController extends Controller
{
    public function index(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('viewAny', Store::class);

        $storeId = $tenantContext->storeId();

        $stores = Store::query()
            ->where('organization_id', $organization->id)
            ->orderBy('name')
            ->get(['id', 'ulid', 'name', 'subdomain'])
            ->map(static fn (Store $s): array => [
                'id' => $s->id,
                'ulid' => $s->ulid,
                'name' => $s->name,
                'subdomain' => $s->subdomain,
            ])
            ->all();

        $designs = StorefrontDesign::query()
            ->with('store:id,name,subdomain')
            ->where('organization_id', $organization->id)
            ->when($storeId !== null, static fn ($q) => $q->where('store_id', $storeId))
            ->orderByDesc('is_active')
            ->orderByDesc('id')
            ->get()
            ->map(static fn (StorefrontDesign $d): array => [
                'ulid' => $d->ulid,
                'name' => $d->name,
                'slug' => $d->slug,
                'is_active' => $d->is_active,
                'theme_preset' => $d->theme_preset,
                'primary_color' => $d->primary_color,
                'store_name' => $d->store->name ?? '',
                'store_subdomain' => $d->store->subdomain ?? '',
                'views_count' => $d->views_count,
                'orders_count' => $d->orders_count,
                'conversion_rate' => $d->views_count > 0
                    ? round(($d->orders_count / $d->views_count) * 100, 1)
                    : 0.0,
                'updated_at' => $d->updated_at?->diffForHumans(),
            ])
            ->all();

        return Inertia::render('dashboard/storefront-builder/index', [
            'designs' => $designs,
            'stores' => $stores,
            'activeStoreId' => $storeId,
            'canManage' => Gate::allows('create', Store::class),
        ]);
    }

    public function store(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('create', Store::class);

        /** @var array{
         *     store_id: int,
         *     name: string,
         *     theme_preset?: string,
         *     primary_color?: string,
         *     activate?: bool
         * } $validated
         */
        $validated = $request->validate([
            'store_id' => ['required', 'integer'],
            'name' => ['required', 'string', 'min:2', 'max:140'],
            'theme_preset' => ['sometimes', 'string', Rule::in(['editorial', 'bold', 'warm', 'minimal'])],
            'primary_color' => ['sometimes', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'activate' => ['sometimes', 'boolean'],
        ]);

        $store = Store::query()
            ->where('organization_id', $organization->id)
            ->whereKey($validated['store_id'])
            ->first();

        abort_if($store === null, 422, 'Selected store does not belong to this organization.');

        $baseSlug = Str::slug($validated['name']) ?: 'design';
        $slug = $baseSlug;
        $suffix = 2;
        while (StorefrontDesign::query()->where('store_id', $store->id)->where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}-{$suffix}";
            $suffix++;
        }

        $hasActive = StorefrontDesign::query()
            ->where('store_id', $store->id)
            ->where('is_active', true)
            ->exists();

        $shouldActivate = (bool) ($validated['activate'] ?? ! $hasActive);

        $design = DB::transaction(static function () use ($organization, $store, $validated, $slug, $shouldActivate): StorefrontDesign {
            if ($shouldActivate) {
                StorefrontDesign::query()
                    ->where('store_id', $store->id)
                    ->where('is_active', true)
                    ->update(['is_active' => false]);
            }

            return StorefrontDesign::query()->create([
                'ulid' => (string) Str::ulid(),
                'organization_id' => $organization->id,
                'store_id' => $store->id,
                'name' => trim($validated['name']),
                'slug' => $slug,
                'is_active' => $shouldActivate,
                'theme_preset' => $validated['theme_preset'] ?? 'editorial',
                'primary_color' => $validated['primary_color'] ?? '#365C48',
                'sections' => StorefrontDesign::defaultSections($store->name),
            ]);
        });

        return redirect()
            ->route('dashboard.storefront-builder.edit', $design->ulid)
            ->with('status', 'Storefront design created. Customize sections and preview live.');
    }

    public function edit(StorefrontDesign $design, TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($design->organization_id === $organization->id, 404);
        $design->loadMissing('store');
        abort_if($design->store === null, 404);
        Gate::authorize('update', $design->store);

        $previewProducts = Product::query()
            ->with('variants')
            ->where('organization_id', $organization->id)
            ->where('status', ProductStatus::Active)
            ->orderByDesc('id')
            ->limit(6)
            ->get()
            ->map(static function (Product $p): array {
                $variant = $p->variants->firstWhere('is_default', true) ?? $p->variants->first();

                return [
                    'slug' => $p->slug,
                    'name' => $p->name,
                    'description' => $p->description,
                    'image_url' => $p->imageUrl(),
                    'price_minor' => $variant->price_minor ?? 0,
                    'currency_code' => $variant->currency_code ?? 'DZD',
                ];
            })
            ->all();

        return Inertia::render('dashboard/storefront-builder/edit', [
            'design' => [
                'ulid' => $design->ulid,
                'name' => $design->name,
                'slug' => $design->slug,
                'is_active' => $design->is_active,
                'theme_preset' => $design->theme_preset,
                'primary_color' => $design->primary_color,
                'sections' => $design->sections,
                'views_count' => $design->views_count,
                'orders_count' => $design->orders_count,
                'store_name' => $design->store->name,
                'store_subdomain' => $design->store->subdomain,
            ],
            'previewProducts' => $previewProducts,
        ]);
    }

    public function update(Request $request, StorefrontDesign $design, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($design->organization_id === $organization->id, 404);
        $design->loadMissing('store');
        abort_if($design->store === null, 404);
        Gate::authorize('update', $design->store);

        /** @var array{
         *     name: string,
         *     theme_preset: string,
         *     primary_color: string,
         *     sections: array<string, mixed>,
         *     is_active?: bool
         * } $validated
         */
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:140'],
            'theme_preset' => ['required', 'string', Rule::in(['editorial', 'bold', 'warm', 'minimal'])],
            'primary_color' => ['required', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'sections' => ['required', 'array'],
            'sections.announcement' => ['required', 'array'],
            'sections.announcement.enabled' => ['required', 'boolean'],
            'sections.announcement.text' => ['nullable', 'string', 'max:200'],
            'sections.hero' => ['required', 'array'],
            'sections.hero.enabled' => ['required', 'boolean'],
            'sections.hero.eyebrow' => ['nullable', 'string', 'max:80'],
            'sections.hero.headline' => ['required', 'string', 'max:180'],
            'sections.hero.subheadline' => ['nullable', 'string', 'max:500'],
            'sections.hero.cta_label' => ['nullable', 'string', 'max:60'],
            'sections.hero.alignment' => ['required', 'string', Rule::in(['start', 'center'])],
            'sections.trust_bar' => ['required', 'array'],
            'sections.trust_bar.enabled' => ['required', 'boolean'],
            'sections.trust_bar.items' => ['array', 'max:4'],
            'sections.trust_bar.items.*' => ['string', 'max:80'],
            'sections.catalog' => ['required', 'array'],
            'sections.catalog.enabled' => ['required', 'boolean'],
            'sections.catalog.title' => ['required', 'string', 'max:120'],
            'sections.catalog.columns' => ['required', 'integer', Rule::in([2, 3, 4])],
            'sections.catalog.show_description' => ['required', 'boolean'],
            'sections.about' => ['required', 'array'],
            'sections.about.enabled' => ['required', 'boolean'],
            'sections.about.title' => ['nullable', 'string', 'max:140'],
            'sections.about.body' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        DB::transaction(static function () use ($design, $validated): void {
            if (($validated['is_active'] ?? false) === true && ! $design->is_active) {
                StorefrontDesign::query()
                    ->where('store_id', $design->store_id)
                    ->where('is_active', true)
                    ->update(['is_active' => false]);
            }

            $design->update([
                'name' => trim($validated['name']),
                'theme_preset' => $validated['theme_preset'],
                'primary_color' => $validated['primary_color'],
                'sections' => $validated['sections'],
                'is_active' => array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : $design->is_active,
            ]);
        });

        return back()->with('status', 'Storefront design saved.');
    }

    public function activate(StorefrontDesign $design, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($design->organization_id === $organization->id, 404);
        $design->loadMissing('store');
        abort_if($design->store === null, 404);
        Gate::authorize('update', $design->store);

        DB::transaction(static function () use ($design): void {
            StorefrontDesign::query()
                ->where('store_id', $design->store_id)
                ->where('is_active', true)
                ->update(['is_active' => false]);

            $design->update(['is_active' => true]);
        });

        return back()->with('status', "\"{$design->name}\" is now the live storefront design.");
    }
}
