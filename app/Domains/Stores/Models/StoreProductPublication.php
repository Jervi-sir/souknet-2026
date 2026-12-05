<?php

declare(strict_types=1);

namespace App\Domains\Stores\Models;

use App\Domains\Organizations\Models\Organization;
use App\Domains\Products\Models\Product;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $organization_id
 * @property int $store_id
 * @property int $product_id
 * @property bool $is_published
 * @property int|null $price_override_minor
 */
#[Fillable([
    'organization_id',
    'store_id',
    'product_id',
    'is_published',
    'price_override_minor',
])]
class StoreProductPublication extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_published' => 'boolean',
            'price_override_minor' => 'integer',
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
