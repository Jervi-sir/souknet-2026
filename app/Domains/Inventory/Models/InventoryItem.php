<?php

declare(strict_types=1);

namespace App\Domains\Inventory\Models;

use App\Domains\Organizations\Models\Organization;
use App\Domains\Products\Models\ProductVariant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $organization_id
 * @property int $product_variant_id
 * @property int $physical_qty
 * @property int $reserved_qty
 * @property int $damaged_qty
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'organization_id',
    'product_variant_id',
    'physical_qty',
    'reserved_qty',
    'damaged_qty',
])]
class InventoryItem extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'physical_qty' => 'integer',
            'reserved_qty' => 'integer',
            'damaged_qty' => 'integer',
        ];
    }

    /**
     * Available stock formula (BR-09): physical_qty - reserved_qty.
     */
    public function availableQty(): int
    {
        return $this->physical_qty - $this->reserved_qty;
    }

    /**
     * @return BelongsTo<Organization, $this>
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * @return BelongsTo<ProductVariant, $this>
     */
    public function variant(): BelongsTo
    {
        return $this->belongsTo(ProductVariant::class, 'product_variant_id');
    }

    /**
     * @return HasMany<StockReservation, $this>
     */
    public function reservations(): HasMany
    {
        return $this->hasMany(StockReservation::class);
    }

    /**
     * @return HasMany<StockMovement, $this>
     */
    public function movements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }
}
