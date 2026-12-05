<?php

declare(strict_types=1);

namespace App\Domains\Products\Models;

use App\Domains\Organizations\Models\Organization;
use App\Domains\Products\Enums\ProductStatus;
use App\Domains\Stores\Models\StoreProductPublication;
use Database\Factories\ProductFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property string $ulid
 * @property int $organization_id
 * @property string $name
 * @property string $slug
 * @property string|null $description
 * @property ProductStatus $status
 * @property bool $is_marketplace_published
 * @property bool $track_inventory
 * @property bool $allow_overselling
 * @property array<string, mixed> $metadata
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'ulid',
    'organization_id',
    'name',
    'slug',
    'description',
    'status',
    'is_marketplace_published',
    'track_inventory',
    'allow_overselling',
    'metadata',
])]
class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::creating(static function (self $product): void {
            if (empty($product->ulid)) {
                $product->ulid = (string) Str::ulid();
            }
        });
    }

    protected static function newFactory(): ProductFactory
    {
        return ProductFactory::new();
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => ProductStatus::class,
            'is_marketplace_published' => 'boolean',
            'track_inventory' => 'boolean',
            'allow_overselling' => 'boolean',
            'metadata' => 'array',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'ulid';
    }

    /**
     * @return BelongsTo<Organization, $this>
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * @return HasMany<ProductVariant, $this>
     */
    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class);
    }

    /**
     * @return HasMany<StoreProductPublication, $this>
     */
    public function storePublications(): HasMany
    {
        return $this->hasMany(StoreProductPublication::class);
    }
}
