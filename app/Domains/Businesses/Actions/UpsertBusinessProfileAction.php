<?php

declare(strict_types=1);

namespace App\Domains\Businesses\Actions;

use App\Domains\Businesses\Models\BusinessProfile;
use App\Domains\Organizations\Models\Organization;
use App\Domains\Stores\Models\Store;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * Validates and persists an organization-level or store-level BusinessProfile.
 */
final class UpsertBusinessProfileAction
{
    public function execute(
        Request $request,
        Organization $organization,
        ?Store $store = null,
        ?BusinessProfile $existing = null,
    ): BusinessProfile {
        $maxYear = (int) now()->format('Y');

        /** @var array{
         *     name: string,
         *     slug: string,
         *     tagline?: string|null,
         *     description?: string|null,
         *     business_category_id?: int|null,
         *     wilaya_id?: int|null,
         *     commune_id?: int|null,
         *     phone?: string|null,
         *     email?: string|null,
         *     website_url?: string|null,
         *     address_line?: string|null,
         *     founded_year?: int|null,
         *     team_size?: string|null,
         *     business_type?: string|null,
         *     social_links?: array{instagram?: string|null, facebook?: string|null, tiktok?: string|null, whatsapp?: string|null}|null,
         *     is_published: bool,
         *     show_track_record?: bool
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
            'commune_id' => ['nullable', 'integer', 'exists:communes,id'],
            'phone' => ['nullable', 'string', 'max:32'],
            'email' => ['nullable', 'email', 'max:180'],
            'website_url' => ['nullable', 'url', 'max:255'],
            'address_line' => ['nullable', 'string', 'max:500'],
            'founded_year' => ['nullable', 'integer', 'min:1900', "max:{$maxYear}"],
            'team_size' => ['nullable', 'string', Rule::in(['1-5', '6-20', '21-50', '50+'])],
            'business_type' => ['nullable', 'string', Rule::in(['retailer', 'wholesaler', 'manufacturer', 'brand', 'importer', 'service'])],
            'social_links' => ['nullable', 'array'],
            'social_links.instagram' => ['nullable', 'string', 'max:255'],
            'social_links.facebook' => ['nullable', 'string', 'max:255'],
            'social_links.tiktok' => ['nullable', 'string', 'max:255'],
            'social_links.whatsapp' => ['nullable', 'string', 'max:64'],
            'logo' => ['nullable', 'image', 'max:2048'],
            'cover' => ['nullable', 'image', 'max:2048'],
            'is_published' => ['required', 'boolean'],
            'show_track_record' => ['sometimes', 'boolean'],
        ]);

        $socialLinks = array_filter([
            'instagram' => isset($validated['social_links']['instagram']) ? trim($validated['social_links']['instagram']) : null,
            'facebook' => isset($validated['social_links']['facebook']) ? trim($validated['social_links']['facebook']) : null,
            'tiktok' => isset($validated['social_links']['tiktok']) ? trim($validated['social_links']['tiktok']) : null,
            'whatsapp' => isset($validated['social_links']['whatsapp']) ? trim($validated['social_links']['whatsapp']) : null,
        ], static fn (?string $v): bool => $v !== null && $v !== '');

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
        return BusinessProfile::query()->updateOrCreate(
            [
                'organization_id' => $organization->id,
                'store_id' => $store?->id,
            ],
            [
                'ulid' => $existing->ulid ?? (string) Str::ulid(),
                ...Arr::except($validated, ['logo', 'cover', 'social_links']),
                'social_links' => $socialLinks,
                'show_track_record' => (bool) ($validated['show_track_record'] ?? $existing?->show_track_record ?? false),
                'logo_path' => $logoPath,
                'cover_path' => $coverPath,
            ],
        );
    }
}
