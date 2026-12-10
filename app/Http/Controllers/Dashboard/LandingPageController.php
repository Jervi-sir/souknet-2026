<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Products\Enums\ProductStatus;
use App\Domains\Products\Models\Product;
use App\Domains\Stores\Models\LandingPage;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class LandingPageController extends Controller
{
    public function index(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        $storeId = $tenantContext->storeId();
        Gate::authorize('viewAny', LandingPage::class);

        $pages = LandingPage::query()
            ->with('product:id,name')
            ->where('organization_id', $organization->id)
            ->when($storeId !== null, static fn ($q) => $q->where('store_id', $storeId))
            ->orderByDesc('id')
            ->get()
            ->map(static fn (LandingPage $lp): array => [
                'ulid' => $lp->ulid,
                'slug' => $lp->slug,
                'title' => $lp->title,
                'headline' => $lp->headline,
                'product_name' => $lp->product->name ?? 'Product',
                'promo_price_minor' => $lp->promo_price_minor,
                'currency_code' => $organization->default_currency_code,
                'is_published' => $lp->is_published,
            ])
            ->all();

        $products = Product::query()
            ->where('organization_id', $organization->id)
            ->where('status', ProductStatus::Active)
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(static fn (Product $p): array => ['id' => $p->id, 'name' => $p->name])
            ->all();

        return Inertia::render('dashboard/landing-pages/index', [
            'pages' => $pages,
            'products' => $products,
            'canCreate' => Gate::allows('create', LandingPage::class),
        ]);
    }

    public function store(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('create', LandingPage::class);

        /** @var array{
         *     product_id: int,
         *     title: string,
         *     slug: string,
         *     headline: string,
         *     subheadline?: string|null,
         *     promo_price_minor?: int|null,
         *     benefits?: list<string>,
         *     is_published?: bool
         * } $validated
         */
        $validated = $request->validate([
            'product_id' => ['required', 'integer'],
            'title' => ['required', 'string', 'min:2', 'max:160'],
            'slug' => ['required', 'string', 'alpha_dash:ascii', 'min:2', 'max:120', Rule::unique('landing_pages', 'slug')],
            'headline' => ['required', 'string', 'min:2', 'max:200'],
            'subheadline' => ['nullable', 'string', 'max:1000'],
            'promo_price_minor' => ['nullable', 'integer', 'min:0'],
            'benefits' => ['sometimes', 'array', 'max:8'],
            'benefits.*' => ['string', 'max:200'],
            'is_published' => ['sometimes', 'boolean'],
        ]);

        $productExists = Product::query()
            ->where('organization_id', $organization->id)
            ->where('id', $validated['product_id'])
            ->exists();

        abort_unless($productExists, 422, 'Selected product does not belong to this organization.');

        LandingPage::query()->create([
            'ulid' => (string) Str::ulid(),
            'organization_id' => $organization->id,
            'store_id' => $tenantContext->storeId(),
            'product_id' => $validated['product_id'],
            'slug' => Str::lower(trim($validated['slug'])),
            'title' => trim($validated['title']),
            'headline' => trim($validated['headline']),
            'subheadline' => $validated['subheadline'] ?? null,
            'benefits' => $validated['benefits'] ?? [],
            'promo_price_minor' => $validated['promo_price_minor'] ?? null,
            'is_published' => (bool) ($validated['is_published'] ?? true),
        ]);

        return back()->with('status', 'Landing page created.');
    }

    public function togglePublish(LandingPage $landingPage, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($landingPage->organization_id === $organization->id, 404);
        Gate::authorize('update', $landingPage);

        $landingPage->update(['is_published' => ! $landingPage->is_published]);

        return back()->with('status', $landingPage->is_published ? 'Landing page published.' : 'Landing page unpublished.');
    }
}
