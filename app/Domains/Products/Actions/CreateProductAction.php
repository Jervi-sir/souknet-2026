<?php

declare(strict_types=1);

namespace App\Domains\Products\Actions;

use App\Domains\Inventory\Actions\AdjustStockAction;
use App\Domains\Inventory\Enums\StockMovementType;
use App\Domains\Inventory\Models\InventoryItem;
use App\Domains\Organizations\Models\Organization;
use App\Domains\Products\Enums\ProductStatus;
use App\Domains\Products\Models\Product;
use App\Domains\Products\Models\ProductVariant;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Atomically creates an organization-owned Product with its default ProductVariant (TD-03)
 * and initial single-warehouse InventoryItem.
 */
final class CreateProductAction
{
    public function __construct(
        private readonly AdjustStockAction $adjustStock,
    ) {}

    /**
     * @param  array{
     *     name: string,
     *     description?: string|null,
     *     sku?: string|null,
     *     price_minor: int,
     *     compare_at_price_minor?: int|null,
     *     initial_stock?: int,
     *     track_inventory?: bool,
     *     allow_overselling?: bool,
     *     status?: string
     * }  $data
     */
    public function execute(Organization $organization, array $data, ?User $actor = null): Product
    {
        return DB::transaction(function () use ($organization, $data, $actor): Product {
            $slug = $this->resolveUniqueSlug($organization, $data['name']);

            $product = Product::query()->create([
                'ulid' => (string) Str::ulid(),
                'organization_id' => $organization->id,
                'name' => trim($data['name']),
                'slug' => $slug,
                'description' => $data['description'] ?? null,
                'status' => isset($data['status']) ? ProductStatus::from($data['status']) : ProductStatus::Active,
                'track_inventory' => $data['track_inventory'] ?? true,
                'allow_overselling' => $data['allow_overselling'] ?? false,
                'metadata' => [],
            ]);

            $variant = ProductVariant::query()->create([
                'organization_id' => $organization->id,
                'product_id' => $product->id,
                'sku' => isset($data['sku']) && trim($data['sku']) !== '' ? strtoupper(trim($data['sku'])) : null,
                'name' => 'Default',
                'is_default' => true,
                'price_minor' => $data['price_minor'],
                'compare_at_price_minor' => $data['compare_at_price_minor'] ?? null,
                'currency_code' => $organization->default_currency_code,
                'options' => [],
                'is_active' => true,
            ]);

            $inventoryItem = InventoryItem::query()->create([
                'organization_id' => $organization->id,
                'product_variant_id' => $variant->id,
                'physical_qty' => 0,
                'reserved_qty' => 0,
                'damaged_qty' => 0,
            ]);

            $initialStock = $data['initial_stock'] ?? 0;
            if ($initialStock > 0) {
                $this->adjustStock->execute(
                    inventoryItem: $inventoryItem,
                    quantityDelta: $initialStock,
                    type: StockMovementType::Received,
                    actor: $actor,
                    notes: 'Initial stock on product creation',
                );
            }

            return $product->load('variants.inventoryItem');
        });
    }

    private function resolveUniqueSlug(Organization $organization, string $name): string
    {
        $base = Str::slug($name);
        if ($base === '') {
            $base = 'product';
        }

        $candidate = $base;
        $suffix = 1;

        while (Product::query()->where('organization_id', $organization->id)->where('slug', $candidate)->exists()) {
            $suffix++;
            $candidate = "{$base}-{$suffix}";
        }

        return $candidate;
    }
}
