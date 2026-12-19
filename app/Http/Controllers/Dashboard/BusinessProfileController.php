<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Businesses\Actions\UpsertBusinessProfileAction;
use App\Domains\Businesses\Enums\VerificationStatus;
use App\Domains\Businesses\Models\BusinessProfile;
use App\Domains\Catalogs\Models\BusinessCategory;
use App\Domains\Catalogs\Models\Wilaya;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class BusinessProfileController extends Controller
{
    public function edit(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        $profile = BusinessProfile::query()
            ->where('organization_id', $organization->id)
            ->whereNull('store_id')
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

        return Inertia::render('dashboard/business-profile/edit', [
            'profile' => $profile !== null ? [
                'name' => $profile->name,
                'slug' => $profile->slug,
                'tagline' => $profile->tagline,
                'description' => $profile->description,
                'business_category_id' => $profile->business_category_id,
                'wilaya_id' => $profile->wilaya_id,
                'phone' => $profile->phone,
                'email' => $profile->email,
                'website_url' => $profile->website_url,
                'address_line' => $profile->address_line,
                'logo_url' => $profile->logoUrl(),
                'cover_url' => $profile->coverUrl(),
                'is_published' => $profile->is_published,
                'verification_status' => $profile->verification_status->value,
                'is_verified' => $profile->isVerified(),
            ] : [
                'name' => $organization->name,
                'slug' => $organization->slug,
                'tagline' => '',
                'description' => '',
                'business_category_id' => null,
                'wilaya_id' => null,
                'phone' => '',
                'email' => '',
                'website_url' => '',
                'address_line' => '',
                'logo_url' => null,
                'cover_url' => null,
                'is_published' => false,
                'verification_status' => VerificationStatus::Unverified->value,
                'is_verified' => false,
            ],
            'categories' => $categories,
            'wilayas' => $wilayas,
        ]);
    }

    public function upsert(
        Request $request,
        TenantContext $tenantContext,
        UpsertBusinessProfileAction $upsert,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        $existing = BusinessProfile::query()
            ->where('organization_id', $organization->id)
            ->whereNull('store_id')
            ->first();
        Gate::authorize('manage', $existing ?? BusinessProfile::class);

        $upsert->execute($request, $organization, null, $existing);

        return back()->with('status', 'Public business profile saved.');
    }
}
