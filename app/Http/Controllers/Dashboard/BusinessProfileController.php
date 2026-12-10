<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Businesses\Enums\VerificationStatus;
use App\Domains\Businesses\Models\BusinessProfile;
use App\Domains\Catalogs\Models\BusinessCategory;
use App\Domains\Catalogs\Models\Wilaya;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class BusinessProfileController extends Controller
{
    public function edit(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        $profile = BusinessProfile::query()->where('organization_id', $organization->id)->first();
        Gate::authorize('manage', $profile ?? BusinessProfile::class);

        $categories = BusinessCategory::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get(['id', 'name_en', 'name_fr'])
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

    public function upsert(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        $existing = BusinessProfile::query()->where('organization_id', $organization->id)->first();
        Gate::authorize('manage', $existing ?? BusinessProfile::class);

        /** @var array{
         *     name: string,
         *     slug: string,
         *     tagline?: string|null,
         *     description?: string|null,
         *     business_category_id?: int|null,
         *     wilaya_id?: int|null,
         *     phone?: string|null,
         *     email?: string|null,
         *     website_url?: string|null,
         *     address_line?: string|null,
         *     is_published: bool
         * } $validated
         */
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:140'],
            'slug' => [
                'required',
                'string',
                'alpha_dash:ascii',
                'min:2',
                'max:90',
                Rule::unique('business_profiles', 'slug')->ignore($existing?->id),
            ],
            'tagline' => ['nullable', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:4000'],
            'business_category_id' => ['nullable', 'integer', 'exists:business_categories,id'],
            'wilaya_id' => ['nullable', 'integer', 'exists:wilayas,id'],
            'phone' => ['nullable', 'string', 'max:32'],
            'email' => ['nullable', 'email', 'max:180'],
            'website_url' => ['nullable', 'url', 'max:255'],
            'address_line' => ['nullable', 'string', 'max:500'],
            'logo' => ['nullable', 'image', 'max:2048'],
            'cover' => ['nullable', 'image', 'max:2048'],
            'is_published' => ['required', 'boolean'],
        ]);

        $logoPath = $existing?->logo_path;
        $logoFile = $request->file('logo');
        if ($logoFile instanceof UploadedFile) {
            if ($logoPath !== null) {
                Storage::disk('public')->delete($logoPath);
            }
            $logoPath = $logoFile->store("business-profiles/{$organization->id}", 'public') ?: $logoPath;
        }

        $coverPath = $existing?->cover_path;
        $coverFile = $request->file('cover');
        if ($coverFile instanceof UploadedFile) {
            if ($coverPath !== null) {
                Storage::disk('public')->delete($coverPath);
            }
            $coverPath = $coverFile->store("business-profiles/{$organization->id}", 'public') ?: $coverPath;
        }

        // Never allow merchants to self-set verification_status (BR-05).
        BusinessProfile::query()->updateOrCreate(
            ['organization_id' => $organization->id],
            [
                'ulid' => $existing->ulid ?? (string) Str::ulid(),
                ...Arr::except($validated, ['logo', 'cover']),
                'logo_path' => $logoPath,
                'cover_path' => $coverPath,
            ],
        );

        return back()->with('status', 'Public business profile saved.');
    }
}
