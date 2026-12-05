<?php

declare(strict_types=1);

namespace App\Domains\Stores\Models;

use App\Domains\Organizations\Models\Organization;
use App\Domains\Products\Models\Product;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

/**
 * Campaign-focused single-product landing page feeding central Orders.
 *
 * @property int $id
 * @property string $ulid
 * @property int $organization_id
 * @property int|null $store_id
 * @property int $product_id
 * @property string $slug
 * @property string $title
 * @property string $headline
 * @property string|null $subheadline
 * @property list<string> $benefits
 * @property int|null $promo_price_minor
 * @property array<string, mixed> $utm_config
 * @property array<string, mixed> $pixel_config
 * @property bool $is_published
 */
#[Fillable([
    'ulid',
    'organization_id',
    'store_id',
    'product_id',
    'slug',
    'title',
    'headline',
    'subheadline',
    'benefits',
    'promo_price_minor',
    'utm_config',
    'pixel_config',
    'is_published',
])]
class LandingPage extends Model
{
    protected static function booted(): void
    {
        static::creating(static function (self $page): void {
            if (empty($page->ulid)) {
                $page->ulid = (string) Str::ulid();
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'benefits' => 'array',
            'promo_price_minor' => 'integer',
            'utm_config' => 'array',
            'pixel_config' => 'array',
            'is_published' => 'boolean',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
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
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
