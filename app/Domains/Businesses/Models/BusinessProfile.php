<?php

declare(strict_types=1);

namespace App\Domains\Businesses\Models;

use App\Domains\Businesses\Enums\VerificationStatus;
use App\Domains\Catalogs\Models\BusinessCategory;
use App\Domains\Catalogs\Models\Commune;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Organizations\Models\Organization;
use App\Domains\Stores\Models\Store;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Public-facing Business Directory profile, independent of e-commerce storefronts (BR-02, BR-03).
 *
 * @property int $id
 * @property string $ulid
 * @property int $organization_id
 * @property int|null $store_id
 * @property int|null $business_category_id
 * @property int|null $wilaya_id
 * @property int|null $commune_id
 * @property string $name
 * @property string $slug
 * @property string|null $tagline
 * @property string|null $description
 * @property string|null $phone
 * @property string|null $email
 * @property string|null $website_url
 * @property string|null $address_line
 * @property int|null $founded_year
 * @property string|null $team_size
 * @property string|null $business_type
 * @property string|null $logo_path
 * @property string|null $cover_path
 * @property array<string, mixed> $opening_hours
 * @property array<string, mixed> $social_links
 * @property bool $is_published
 * @property bool $show_track_record
 * @property VerificationStatus $verification_status
 * @property Carbon|null $verified_at
 */
#[Fillable([
    'ulid',
    'organization_id',
    'store_id',
    'business_category_id',
    'wilaya_id',
    'commune_id',
    'name',
    'slug',
    'tagline',
    'description',
    'phone',
    'email',
    'website_url',
    'address_line',
    'founded_year',
    'team_size',
    'business_type',
    'logo_path',
    'cover_path',
    'opening_hours',
    'social_links',
    'is_published',
    'show_track_record',
    'verification_status',
    'verified_at',
])]
class BusinessProfile extends Model
{
    protected static function booted(): void
    {
        static::creating(static function (self $profile): void {
            if (empty($profile->ulid)) {
                $profile->ulid = (string) Str::ulid();
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'founded_year' => 'integer',
            'opening_hours' => 'array',
            'social_links' => 'array',
            'is_published' => 'boolean',
            'show_track_record' => 'boolean',
            'verification_status' => VerificationStatus::class,
            'verified_at' => 'datetime',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    public function isVerified(): bool
    {
        return $this->verification_status === VerificationStatus::Verified && $this->verified_at !== null;
    }

    public function logoUrl(): ?string
    {
        return $this->logo_path !== null ? Storage::disk('public')->url($this->logo_path) : null;
    }

    public function coverUrl(): ?string
    {
        return $this->cover_path !== null ? Storage::disk('public')->url($this->cover_path) : null;
    }

    /**
     * @return BelongsTo<Organization, $this>
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * @return BelongsTo<Store, $this>
     */
    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    /**
     * @return BelongsTo<BusinessCategory, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(BusinessCategory::class, 'business_category_id');
    }

    /**
     * @return BelongsTo<Wilaya, $this>
     */
    public function wilaya(): BelongsTo
    {
        return $this->belongsTo(Wilaya::class);
    }

    /**
     * @return BelongsTo<Commune, $this>
     */
    public function commune(): BelongsTo
    {
        return $this->belongsTo(Commune::class);
    }
}
