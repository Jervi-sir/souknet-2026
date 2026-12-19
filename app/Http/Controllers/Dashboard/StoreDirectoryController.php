<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Businesses\Actions\UpsertBusinessProfileAction;
use App\Domains\Businesses\Enums\VerificationStatus;
use App\Domains\Businesses\Models\BusinessProfile;
use App\Domains\Catalogs\Models\BusinessCategory;
use App\Domains\Catalogs\Models\Commune;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Stores\Models\Store;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class StoreDirectoryController extends Controller
{
    public function edit(Store $store, TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($store->organization_id === $organization->id, 404);

        $profile = BusinessProfile::query()
            ->where('organization_id', $organization->id)
            ->where('store_id', $store->id)
            ->first();
        Gate::authorize('manage', $profile ?? BusinessProfile::class);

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

        $communes = Commune::query()
            ->where('is_active', true)
            ->orderBy('name_fr')
            ->get(['id', 'wilaya_id', 'name_fr'])
            ->map(static fn (Commune $c): array => [
                'id' => $c->id,
                'wilaya_id' => $c->wilaya_id,
                'label' => $c->name_fr,
            ])
            ->all();

        /** @var array<string, mixed> $social */
        $social = $profile?->social_links ?? [];

        return Inertia::render('dashboard/stores/directory', [
            'store' => [
                'ulid' => $store->ulid,
                'name' => $store->name,
                'subdomain' => $store->subdomain,
                'is_published' => $store->is_published,
            ],
            'profile' => $profile !== null ? [
                'name' => $profile->name,
                'slug' => $profile->slug,
                'tagline' => $profile->tagline,
                'description' => $profile->description,
                'business_category_id' => $profile->business_category_id,
                'wilaya_id' => $profile->wilaya_id,
                'commune_id' => $profile->commune_id,
                'phone' => $profile->phone,
                'email' => $profile->email,
                'website_url' => $profile->website_url,
                'address_line' => $profile->address_line,
                'founded_year' => $profile->founded_year,
                'team_size' => $profile->team_size,
                'business_type' => $profile->business_type,
                'social_links' => [
                    'instagram' => is_string($social['instagram'] ?? null) ? $social['instagram'] : '',
                    'facebook' => is_string($social['facebook'] ?? null) ? $social['facebook'] : '',
                    'tiktok' => is_string($social['tiktok'] ?? null) ? $social['tiktok'] : '',
                    'whatsapp' => is_string($social['whatsapp'] ?? null) ? $social['whatsapp'] : '',
                ],
                'logo_url' => $profile->logoUrl(),
                'cover_url' => $profile->coverUrl(),
                'is_published' => $profile->is_published,
                'show_track_record' => $profile->show_track_record,
                'verification_status' => $profile->verification_status->value,
                'is_verified' => $profile->isVerified(),
            ] : [
                'name' => $store->name,
                'slug' => $store->slug,
                'tagline' => '',
                'description' => '',
                'business_category_id' => null,
                'wilaya_id' => null,
                'commune_id' => null,
                'phone' => '',
                'email' => '',
                'website_url' => route('storefront.home', $store->subdomain),
                'address_line' => '',
                'founded_year' => null,
                'team_size' => null,
                'business_type' => null,
                'social_links' => [
                    'instagram' => '',
                    'facebook' => '',
                    'tiktok' => '',
                    'whatsapp' => '',
                ],
                'logo_url' => null,
                'cover_url' => null,
                'is_published' => false,
                'show_track_record' => false,
                'verification_status' => VerificationStatus::Unverified->value,
                'is_verified' => false,
            ],
            'categories' => $categories,
            'wilayas' => $wilayas,
            'communes' => $communes,
        ]);
    }

    public function upsert(
        Request $request,
        Store $store,
        TenantContext $tenantContext,
        UpsertBusinessProfileAction $upsert,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($store->organization_id === $organization->id, 404);

        $existing = BusinessProfile::query()
            ->where('organization_id', $organization->id)
            ->where('store_id', $store->id)
            ->first();
        Gate::authorize('manage', $existing ?? BusinessProfile::class);

        $upsert->execute($request, $organization, $store, $existing);

        return back()->with('status', 'Store directory listing saved.');
    }
}
