<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Businesses\Models\BusinessProfile;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Orders\Models\Order;
use App\Domains\Products\Enums\ProductStatus;
use App\Domains\Products\Models\Product;
use App\Domains\Stores\Models\LandingPage;
use App\Domains\Stores\Models\Store;
use App\Http\Controllers\Controller;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Guided step-by-step merchant onboarding journey: Organization -> Store -> First Product -> Go Live.
 */
class GettingStartedController extends Controller
{
    public function index(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organization();

        if ($organization === null) {
            return Inertia::render('dashboard/getting-started', [
                'progress' => [
                    'has_organization' => false,
                    'has_store' => false,
                    'has_product' => false,
                    'has_channel_presence' => false,
                    'has_order' => false,
                    'stores_count' => 0,
                    'products_count' => 0,
                    'orders_count' => 0,
                    'first_store' => null,
                    'first_product' => null,
                ],
                'channelData' => [
                    'products' => [],
                    'wilayas' => [],
                    'business_profile' => null,
                ],
            ]);
        }

        $firstStore = Store::query()
            ->where('organization_id', $organization->id)
            ->orderBy('id')
            ->first(['name', 'subdomain', 'is_published']);

        $products = Product::query()
            ->where('organization_id', $organization->id)
            ->where('status', ProductStatus::Active)
            ->orderBy('id')
            ->get(['id', 'ulid', 'name', 'is_marketplace_published']);

        $firstProduct = $products->first();

        $storesCount = Store::query()->where('organization_id', $organization->id)->count();
        $productsCount = Product::query()->where('organization_id', $organization->id)->count();
        $ordersCount = Order::query()->where('organization_id', $organization->id)->count();

        $profile = BusinessProfile::query()
            ->where('organization_id', $organization->id)
            ->first();

        $hasBusinessProfile = $profile !== null && $profile->is_published;

        $hasLandingPage = LandingPage::query()
            ->where('organization_id', $organization->id)
            ->where('is_published', true)
            ->exists();

        $hasMarketplaceProduct = $products->contains(static fn (Product $p): bool => $p->is_marketplace_published);

        $wilayas = Wilaya::query()
            ->where('is_active', true)
            ->orderBy('code')
            ->get(['id', 'code', 'name_fr'])
            ->map(static fn (Wilaya $w): array => ['id' => $w->id, 'label' => "{$w->code} - {$w->name_fr}"])
            ->all();

        return Inertia::render('dashboard/getting-started', [
            'progress' => [
                'has_organization' => true,
                'has_store' => $storesCount > 0,
                'has_product' => $productsCount > 0,
                'has_channel_presence' => $hasBusinessProfile || $hasLandingPage || $hasMarketplaceProduct,
                'has_order' => $ordersCount > 0,
                'stores_count' => $storesCount,
                'products_count' => $productsCount,
                'orders_count' => $ordersCount,
                'first_store' => $firstStore !== null ? [
                    'name' => $firstStore->name,
                    'subdomain' => $firstStore->subdomain,
                    'is_published' => $firstStore->is_published,
                ] : null,
                'first_product' => $firstProduct !== null ? [
                    'ulid' => $firstProduct->ulid,
                    'name' => $firstProduct->name,
                    'is_marketplace_published' => $firstProduct->is_marketplace_published,
                ] : null,
            ],
            'channelData' => [
                'products' => $products->map(static fn (Product $p): array => [
                    'id' => $p->id,
                    'ulid' => $p->ulid,
                    'name' => $p->name,
                    'is_marketplace_published' => $p->is_marketplace_published,
                ])->all(),
                'wilayas' => $wilayas,
                'business_profile' => [
                    'name' => $profile->name ?? $organization->name,
                    'slug' => $profile->slug ?? $organization->slug,
                    'tagline' => $profile->tagline ?? '',
                    'wilaya_id' => $profile?->wilaya_id,
                    'phone' => $profile->phone ?? '',
                    'is_published' => $profile->is_published ?? true,
                ],
            ],
        ]);
    }
}
