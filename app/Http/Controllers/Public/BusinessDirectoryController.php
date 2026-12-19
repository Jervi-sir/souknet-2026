<?php

declare(strict_types=1);

namespace App\Http\Controllers\Public;

use App\Domains\Businesses\Models\BusinessProfile;
use App\Domains\Catalogs\Models\BusinessCategory;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Delivery\Enums\ShipmentStatus;
use App\Domains\Delivery\Models\Shipment;
use App\Domains\Orders\Enums\DeliveryStatus;
use App\Domains\Orders\Models\Order;
use App\Domains\Organizations\Enums\OrganizationStatus;
use App\Domains\Products\Enums\ProductStatus;
use App\Domains\Products\Models\Product;
use App\Domains\Stores\Enums\StoreStatus;
use App\Domains\Stores\Models\Store;
use App\Domains\Stores\Models\StoreProductPublication;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BusinessDirectoryController extends Controller
{
    public function index(Request $request): Response
    {
        $search = is_string($request->query('q')) ? trim($request->query('q')) : '';
        $categoryId = is_numeric($request->query('category')) ? (int) $request->query('category') : null;
        $wilayaId = is_numeric($request->query('wilaya')) ? (int) $request->query('wilaya') : null;
        $verifiedOnly = $request->boolean('verified');

        $businesses = BusinessProfile::query()
            ->with(['category:id,name_en', 'wilaya:id,code,name_fr'])
            ->where('is_published', true)
            ->whereHas('organization', static fn ($q) => $q->where('status', OrganizationStatus::Active))
            ->when($verifiedOnly, static fn ($q) => $q->whereNotNull('verified_at'))
            ->when($search !== '', static function ($q) use ($search): void {
                $q->where(static function ($sub) use ($search): void {
                    $sub->where('name', 'ilike', "%{$search}%")
                        ->orWhere('tagline', 'ilike', "%{$search}%")
                        ->orWhere('description', 'ilike', "%{$search}%");
                });
            })
            ->when($categoryId !== null, static fn ($q) => $q->where('business_category_id', $categoryId))
            ->when($wilayaId !== null, static fn ($q) => $q->where('wilaya_id', $wilayaId))
            ->orderByDesc('verified_at')
            ->orderBy('name')
            ->limit(60)
            ->get();

        $orgIds = $businesses->pluck('organization_id')->unique()->values();

        $productCounts = Product::query()
            ->whereIn('organization_id', $orgIds)
            ->where('status', ProductStatus::Active)
            ->selectRaw('organization_id, COUNT(*) as total')
            ->groupBy('organization_id')
            ->pluck('total', 'organization_id');

        $storeSubdomains = Store::query()
            ->whereIn('organization_id', $orgIds)
            ->where('status', StoreStatus::Active)
            ->where('is_published', true)
            ->pluck('subdomain', 'organization_id');

        $businessItems = $businesses
            ->map(static fn (BusinessProfile $p): array => [
                'slug' => $p->slug,
                'name' => $p->name,
                'tagline' => $p->tagline,
                'category' => $p->category?->name_en,
                'wilaya' => $p->wilaya !== null ? "{$p->wilaya->code} - {$p->wilaya->name_fr}" : null,
                'is_verified' => $p->isVerified(),
                'logo_url' => $p->logoUrl(),
                'cover_url' => $p->coverUrl(),
                'product_count' => (int) ($productCounts[$p->organization_id] ?? 0),
                'store_subdomain' => $storeSubdomains[$p->organization_id] ?? null,
            ])
            ->all();

        $categories = BusinessCategory::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get(['id', 'name_en'])
            ->map(static fn (BusinessCategory $c): array => ['id' => $c->id, 'label' => $c->name_en])
            ->all();

        $wilayas = Wilaya::query()
            ->where('is_active', true)
            ->orderBy('code')
            ->get(['id', 'code', 'name_fr'])
            ->map(static fn (Wilaya $w): array => ['id' => $w->id, 'label' => "{$w->code} - {$w->name_fr}"])
            ->all();

        return Inertia::render('directory/index', [
            'businesses' => $businessItems,
            'categories' => $categories,
            'wilayas' => $wilayas,
            'filters' => [
                'q' => $search,
                'category' => $categoryId !== null ? (string) $categoryId : '',
                'wilaya' => $wilayaId !== null ? (string) $wilayaId : '',
                'verified' => $verifiedOnly,
            ],
        ]);
    }

    public function show(BusinessProfile $businessProfile): Response
    {
        abort_unless($businessProfile->is_published, 404);
        $businessProfile->loadMissing(['organization', 'category:id,name_en', 'wilaya:id,code,name_fr', 'commune:id,name_fr']);
        abort_unless($businessProfile->organization !== null && $businessProfile->organization->isActive(), 404);

        $publicStore = $businessProfile->store_id !== null
            ? Store::query()
                ->whereKey($businessProfile->store_id)
                ->where('organization_id', $businessProfile->organization_id)
                ->where('status', StoreStatus::Active)
                ->where('is_published', true)
                ->first(['id', 'name', 'subdomain'])
            : Store::query()
                ->where('organization_id', $businessProfile->organization_id)
                ->where('status', StoreStatus::Active)
                ->where('is_published', true)
                ->first(['id', 'name', 'subdomain']);

        $catalogQuery = Product::query()
            ->with('variants')
            ->where('organization_id', $businessProfile->organization_id)
            ->where('status', ProductStatus::Active);

        if ($businessProfile->store_id !== null) {
            $hasStorePublications = StoreProductPublication::query()
                ->where('organization_id', $businessProfile->organization_id)
                ->where('store_id', $businessProfile->store_id)
                ->exists();

            if ($hasStorePublications) {
                $publishedIds = StoreProductPublication::query()
                    ->where('organization_id', $businessProfile->organization_id)
                    ->where('store_id', $businessProfile->store_id)
                    ->where('is_published', true)
                    ->pluck('product_id');

                $catalogQuery->whereIn('id', $publishedIds);
            }
        }

        $catalog = $catalogQuery
            ->orderByDesc('id')
            ->limit(12)
            ->get()
            ->map(static function (Product $product): array {
                $variant = $product->variants->firstWhere('is_default', true) ?? $product->variants->first();

                return [
                    'ulid' => $product->ulid,
                    'slug' => $product->slug,
                    'name' => $product->name,
                    'image_url' => $product->imageUrl(),
                    'is_marketplace_published' => $product->is_marketplace_published,
                    'price_minor' => $variant->price_minor ?? 0,
                    'currency_code' => $variant->currency_code ?? 'DZD',
                ];
            })
            ->all();

        $relatedBusinesses = BusinessProfile::query()
            ->with(['category:id,name_en', 'wilaya:id,code,name_fr'])
            ->whereKeyNot($businessProfile->id)
            ->where('is_published', true)
            ->whereHas('organization', static fn ($q) => $q->where('status', OrganizationStatus::Active))
            ->orderByRaw('CASE WHEN business_category_id = ? THEN 0 WHEN wilaya_id = ? THEN 1 ELSE 2 END', [
                $businessProfile->business_category_id ?? 0,
                $businessProfile->wilaya_id ?? 0,
            ])
            ->orderByDesc('verified_at')
            ->limit(3)
            ->get()
            ->map(static fn (BusinessProfile $p): array => [
                'slug' => $p->slug,
                'name' => $p->name,
                'tagline' => $p->tagline,
                'category' => $p->category?->name_en,
                'wilaya' => $p->wilaya !== null ? "{$p->wilaya->code} - {$p->wilaya->name_fr}" : null,
                'is_verified' => $p->isVerified(),
                'logo_url' => $p->logoUrl(),
                'cover_url' => $p->coverUrl(),
            ])
            ->all();

        $trackRecord = null;
        if ($businessProfile->show_track_record) {
            $ordersQuery = Order::query()->where('organization_id', $businessProfile->organization_id);
            if ($businessProfile->store_id !== null) {
                $ordersQuery->where('store_id', $businessProfile->store_id);
            }

            $deliveredCount = (clone $ordersQuery)
                ->where('delivery_status', DeliveryStatus::Delivered)
                ->count();

            $shipmentsQuery = Shipment::query()->where('organization_id', $businessProfile->organization_id);
            if ($businessProfile->store_id !== null) {
                $shipmentsQuery->whereHas('order', static fn ($q) => $q->where('store_id', $businessProfile->store_id));
            }

            $completedDelivered = (clone $shipmentsQuery)->where('status', ShipmentStatus::Delivered)->count();
            $completedFailed = (clone $shipmentsQuery)
                ->whereIn('status', [ShipmentStatus::Returned, ShipmentStatus::DeliveryFailed])
                ->count();
            $totalCompleted = $completedDelivered + $completedFailed;

            $ordersTier = match (true) {
                $deliveredCount >= 1000 => '1,000+',
                $deliveredCount >= 500 => '500+',
                $deliveredCount >= 100 => '100+',
                $deliveredCount >= 50 => '50+',
                $deliveredCount >= 10 => '10+',
                default => (string) $deliveredCount,
            };

            $trackRecord = [
                'active_since' => $businessProfile->organization->created_at?->format('M Y'),
                'orders_fulfilled_tier' => $ordersTier,
                'delivery_success_rate' => $totalCompleted >= 5
                    ? (int) round(($completedDelivered / $totalCompleted) * 100)
                    : null,
            ];
        }

        /** @var array<string, mixed> $social */
        $social = $businessProfile->social_links ?? [];

        return Inertia::render('directory/show', [
            'business' => [
                'slug' => $businessProfile->slug,
                'name' => $businessProfile->name,
                'tagline' => $businessProfile->tagline,
                'description' => $businessProfile->description,
                'category' => $businessProfile->category?->name_en,
                'wilaya' => $businessProfile->wilaya !== null ? "{$businessProfile->wilaya->code} - {$businessProfile->wilaya->name_fr}" : null,
                'commune' => $businessProfile->commune?->name_fr,
                'address_line' => $businessProfile->address_line,
                'founded_year' => $businessProfile->founded_year,
                'team_size' => $businessProfile->team_size,
                'business_type' => $businessProfile->business_type,
                'social_links' => [
                    'instagram' => is_string($social['instagram'] ?? null) ? $social['instagram'] : null,
                    'facebook' => is_string($social['facebook'] ?? null) ? $social['facebook'] : null,
                    'tiktok' => is_string($social['tiktok'] ?? null) ? $social['tiktok'] : null,
                    'whatsapp' => is_string($social['whatsapp'] ?? null) ? $social['whatsapp'] : null,
                ],
                'track_record' => $trackRecord,
                'phone' => $businessProfile->phone,
                'email' => $businessProfile->email,
                'website_url' => $businessProfile->website_url,
                'logo_url' => $businessProfile->logoUrl(),
                'cover_url' => $businessProfile->coverUrl(),
                'is_verified' => $businessProfile->isVerified(),
            ],
            'storefront' => $publicStore !== null ? [
                'name' => $publicStore->name,
                'subdomain' => $publicStore->subdomain,
            ] : null,
            'catalog' => $catalog,
            'relatedBusinesses' => $relatedBusinesses,
        ]);
    }
}
