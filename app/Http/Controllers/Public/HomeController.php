<?php

declare(strict_types=1);

namespace App\Http\Controllers\Public;

use App\Domains\Businesses\Enums\VerificationStatus;
use App\Domains\Businesses\Models\BusinessProfile;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Organizations\Enums\OrganizationStatus;
use App\Domains\Products\Enums\ProductStatus;
use App\Domains\Products\Models\Product;
use App\Http\Controllers\Controller;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Fortify\Features;

/**
 * Editorial Souknet homepage with live, factual ecosystem metrics and featured listings.
 */
class HomeController extends Controller
{
    public function index(): Response
    {
        $businessesCount = BusinessProfile::query()
            ->where('is_published', true)
            ->whereHas('organization', static fn ($q) => $q->where('status', OrganizationStatus::Active))
            ->count();

        $marketplaceProductsCount = Product::query()
            ->where('status', ProductStatus::Active)
            ->where('is_marketplace_published', true)
            ->whereHas('organization', static fn ($q) => $q->where('status', OrganizationStatus::Active))
            ->count();

        $wilayasCount = Wilaya::query()->where('is_active', true)->count();

        $featuredBusinesses = BusinessProfile::query()
            ->with(['wilaya:id,code,name_fr', 'category:id,name_en'])
            ->where('is_published', true)
            ->whereHas('organization', static fn ($q) => $q->where('status', OrganizationStatus::Active))
            ->orderByRaw("CASE WHEN verification_status = 'verified' THEN 0 ELSE 1 END")
            ->orderByDesc('id')
            ->limit(3)
            ->get()
            ->map(static fn (BusinessProfile $bp): array => [
                'slug' => $bp->slug,
                'name' => $bp->name,
                'tagline' => $bp->tagline,
                'wilaya' => $bp->wilaya !== null ? "{$bp->wilaya->code} - {$bp->wilaya->name_fr}" : null,
                'category' => $bp->category->name_en ?? null,
                'is_verified' => $bp->verification_status === VerificationStatus::Verified,
            ])
            ->all();

        $featuredProducts = Product::query()
            ->with(['organization:id,name', 'variants'])
            ->where('status', ProductStatus::Active)
            ->where('is_marketplace_published', true)
            ->whereHas('organization', static fn ($q) => $q->where('status', OrganizationStatus::Active))
            ->orderByDesc('id')
            ->limit(4)
            ->get()
            ->map(static function (Product $p): array {
                $variant = $p->variants->firstWhere('is_default', true) ?? $p->variants->first();

                return [
                    'ulid' => $p->ulid,
                    'name' => $p->name,
                    'merchant_name' => $p->organization->name ?? '',
                    'price_minor' => $variant->price_minor ?? 0,
                    'currency_code' => $variant->currency_code ?? 'DZD',
                ];
            })
            ->all();

        return Inertia::render('welcome', [
            'canRegister' => Features::enabled(Features::registration()),
            'stats' => [
                'wilayas_count' => $wilayasCount > 0 ? $wilayasCount : 58,
                'businesses_count' => $businessesCount,
                'marketplace_products_count' => $marketplaceProductsCount,
            ],
            'featuredBusinesses' => $featuredBusinesses,
            'featuredProducts' => $featuredProducts,
        ]);
    }
}
