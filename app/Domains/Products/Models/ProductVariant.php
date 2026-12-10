<?php

declare(strict_types=1);

namespace App\Domains\Products\Models;

use App\Domains\Inventory\Models\InventoryItem;
use App\Domains\Organizations\Models\Organization;
use Database\Factories\ProductVariantFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $organization_id
 * @property int $product_id
 * @property string|null $sku
 * @property string $name
 * @property bool $is_default
 * @property int $price_minor
 * @property int|null $compare_at_price_minor
 * @property int|null $cost_price_minor
 * @property string $currency_code
 * @property int|null $weight_grams
 * @property array<string, mixed> $options
 * @property bool $is_active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'organization_id',
    'product_id',
    'sku',
    'name',
    'is_default',
    'price_minor',
    'compare_at_price_minor',
    'cost_price_minor',
    'currency_code',
    'weight_grams',
    'options',
    'is_active',
])]
class ProductVariant extends Model
{
    /** @use HasFactory<ProductVariantFactory> */
    use HasFactory;

    protected static function newFactory(): ProductVariantFactory
    {
        return ProductVariantFactory::new();
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_default' => 'boolean',
            'price_minor' => 'integer',
            'compare_at_price_minor' => 'integer',
            'cost_price_minor' => 'integer',
            'weight_grams' => 'integer',
            'options' => 'array',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<Organization, $this>
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /**
     * @return HasOne<InventoryItem, $this>
     */
    public function inventoryItem(): HasOne
    {
        return $this->hasOne(InventoryItem::class);
    }
}
