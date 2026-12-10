<?php

declare(strict_types=1);

namespace App\Domains\Stores\Models;

use App\Domains\Organizations\Models\Organization;
use App\Domains\Stores\Enums\StoreStatus;
use Database\Factories\StoreFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property string $ulid
 * @property int $organization_id
 * @property string $name
 * @property string $slug
 * @property string $subdomain
 * @property string|null $logo_path
 * @property string|null $description
 * @property string|null $support_phone
 * @property StoreStatus $status
 * @property bool $is_published
 * @property array<string, mixed> $settings
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'ulid',
    'organization_id',
    'name',
    'slug',
    'subdomain',
    'logo_path',
    'description',
    'support_phone',
    'status',
    'is_published',
    'settings',
])]
class Store extends Model
{
    /** @use HasFactory<StoreFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::creating(static function (self $store): void {
            if (empty($store->ulid)) {
                $store->ulid = (string) Str::ulid();
            }
        });
    }

    protected static function newFactory(): StoreFactory
    {
        return StoreFactory::new();
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => StoreStatus::class,
            'is_published' => 'boolean',
            'settings' => 'array',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'ulid';
    }

    public function logoUrl(): ?string
    {
        return $this->logo_path !== null && $this->logo_path !== ''
            ? Storage::disk('public')->url($this->logo_path)
            : null;
    }

    /**
     * @return BelongsTo<Organization, $this>
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * @return HasMany<StoreProductPublication, $this>
     */
    public function productPublications(): HasMany
    {
        return $this->hasMany(StoreProductPublication::class);
    }
}
