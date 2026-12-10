<?php

declare(strict_types=1);

namespace App\Domains\Products\Models;

use App\Domains\Catalogs\Models\BusinessCategory;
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
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property string $ulid
 * @property int $organization_id
 * @property int|null $category_id
 * @property string $name
 * @property string $slug
 * @property string|null $description
 * @property string|null $image_path
 * @property ProductStatus $status
 * @property bool $is_marketplace_published
 * @property bool $track_inventory
 * @property bool $allow_overselling
 * @property int|null $weight_grams
 * @property array<string, mixed> $metadata
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'ulid',
    'organization_id',
    'category_id',
    'name',
    'slug',
    'description',
    'image_path',
    'status',
    'is_marketplace_published',
    'track_inventory',
    'allow_overselling',
    'weight_grams',
    'metadata',
])]
class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory;

    /**
     * @var array<string, array{label: string, description: string, swatch: string}>
     */
    public const array AVAILABLE_THEMES = [
        'editorial' => [
            'label' => 'Editorial',
            'description' => 'Warm ivory & forest green storytelling layout.',
            'swatch' => '#365C48',
        ],
        'bold' => [
            'label' => 'Bold Promo',
            'description' => 'High-contrast conversion & urgency highlights.',
            'swatch' => '#C2410C',
        ],
        'warm' => [
            'label' => 'Warm Artisan',
            'description' => 'Earthy, craft-oriented product presentation.',
            'swatch' => '#B45309',
        ],
        'minimal' => [
            'label' => 'Minimal Clean',
            'description' => 'Crisp, distraction-free gallery focus.',
            'swatch' => '#18181B',
        ],
        'luxury' => [
            'label' => 'Luxury Showcase',
            'description' => 'Refined dark-toned premium product framing.',
            'swatch' => '#78350F',
        ],
        'tech' => [
            'label' => 'Tech Spec',
            'description' => 'Structured spec-first layout for gadgets & gear.',
            'swatch' => '#1D4ED8',
        ],
    ];

    /**
     * @return list<string>
     */
    public function themes(): array
    {
        $raw = $this->metadata['themes'] ?? ['editorial'];
        if (! is_array($raw)) {
            return ['editorial'];
        }

        $valid = array_values(array_filter(
            $raw,
            static fn (mixed $item): bool => is_string($item) && array_key_exists($item, self::AVAILABLE_THEMES),
        ));

        return $valid !== [] ? $valid : ['editorial'];
    }

    /**
     * @return list<array{code: string, label: string, description: string, swatch: string}>
     */
    public static function themeOptions(): array
    {
        $options = [];
        foreach (self::AVAILABLE_THEMES as $code => $meta) {
            $options[] = [
                'code' => $code,
                'label' => $meta['label'],
                'description' => $meta['description'],
                'swatch' => $meta['swatch'],
            ];
        }

        return $options;
    }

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
            'weight_grams' => 'integer',
            'metadata' => 'array',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'ulid';
    }

    public function imageUrl(): ?string
    {
        return $this->image_path !== null ? Storage::disk('public')->url($this->image_path) : null;
    }

    /**
     * @return BelongsTo<Organization, $this>
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * @return BelongsTo<BusinessCategory, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(BusinessCategory::class, 'category_id');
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
