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
 * Atomically creates an organization-owned Product with either its default ProductVariant (TD-03)
 * or multiple custom variants, each with its own InventoryItem and optional initial stock.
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
     *     category_id?: int|null,
     *     sku?: string|null,
     *     price_minor: int,
     *     compare_at_price_minor?: int|null,
     *     cost_price_minor?: int|null,
     *     weight_grams?: int|null,
     *     initial_stock?: int,
     *     track_inventory?: bool,
     *     allow_overselling?: bool,
     *     is_marketplace_published?: bool,
     *     status?: string,
     *     themes?: array<int, string>,
     *     variants?: array<int, array{
     *         name: string,
     *         sku?: string|null,
     *         price_minor: int,
     *         compare_at_price_minor?: int|null,
     *         cost_price_minor?: int|null,
     *         weight_grams?: int|null,
     *         initial_stock?: int,
     *         options?: array<string, string>,
     *         is_active?: bool
     *     }>
     * }  $data
     */
    public function execute(Organization $organization, array $data, ?User $actor = null): Product
    {
        return DB::transaction(function () use ($organization, $data, $actor): Product {
            $slug = $this->resolveUniqueSlug($organization, $data['name']);

            $themesInput = $data['themes'] ?? ['editorial'];
            $themes = array_values(array_unique(array_filter(
                $themesInput,
                static fn (string $code): bool => array_key_exists($code, Product::AVAILABLE_THEMES),
            )));
            if ($themes === []) {
                $themes = ['editorial'];
            }

            $product = Product::query()->create([
                'ulid' => (string) Str::ulid(),
                'organization_id' => $organization->id,
                'category_id' => isset($data['category_id']) ? (int) $data['category_id'] : null,
                'name' => trim($data['name']),
                'slug' => $slug,
                'description' => isset($data['description']) && trim($data['description']) !== ''
                    ? trim($data['description'])
                    : null,
                'status' => isset($data['status']) ? ProductStatus::from($data['status']) : ProductStatus::Active,
                'is_marketplace_published' => (bool) ($data['is_marketplace_published'] ?? false),
                'track_inventory' => (bool) ($data['track_inventory'] ?? true),
                'allow_overselling' => (bool) ($data['allow_overselling'] ?? false),
                'weight_grams' => isset($data['weight_grams']) ? (int) $data['weight_grams'] : null,
                'metadata' => ['themes' => $themes],
            ]);

            $variantsInput = $data['variants'] ?? [];

            if ($variantsInput !== []) {
                foreach (array_values($variantsInput) as $index => $variantData) {
                    $this->createVariantWithStock(
                        organization: $organization,
                        product: $product,
                        variantData: [
                            'name' => trim($variantData['name']),
                            'sku' => $variantData['sku'] ?? null,
                            'is_default' => $index === 0,
                            'price_minor' => (int) $variantData['price_minor'],
                            'compare_at_price_minor' => isset($variantData['compare_at_price_minor']) ? (int) $variantData['compare_at_price_minor'] : null,
                            'cost_price_minor' => isset($variantData['cost_price_minor']) ? (int) $variantData['cost_price_minor'] : null,
                            'weight_grams' => isset($variantData['weight_grams'])
                                ? (int) $variantData['weight_grams']
                                : (isset($data['weight_grams']) ? (int) $data['weight_grams'] : null),
                            'options' => $variantData['options'] ?? [],
                            'is_active' => (bool) ($variantData['is_active'] ?? true),
                            'initial_stock' => (int) ($variantData['initial_stock'] ?? 0),
                        ],
                        actor: $actor,
                    );
                }
            } else {
                $this->createVariantWithStock(
                    organization: $organization,
                    product: $product,
                    variantData: [
                        'name' => 'Default',
                        'sku' => $data['sku'] ?? null,
                        'is_default' => true,
                        'price_minor' => (int) $data['price_minor'],
                        'compare_at_price_minor' => isset($data['compare_at_price_minor']) ? (int) $data['compare_at_price_minor'] : null,
                        'cost_price_minor' => isset($data['cost_price_minor']) ? (int) $data['cost_price_minor'] : null,
                        'weight_grams' => isset($data['weight_grams']) ? (int) $data['weight_grams'] : null,
                        'options' => [],
                        'is_active' => true,
                        'initial_stock' => (int) ($data['initial_stock'] ?? 0),
                    ],
                    actor: $actor,
                );
            }

            return $product->load('variants.inventoryItem');
        });
    }

    /**
     * @param  array{
     *     name: string,
     *     sku: string|null,
     *     is_default: bool,
     *     price_minor: int,
     *     compare_at_price_minor: int|null,
     *     cost_price_minor: int|null,
     *     weight_grams: int|null,
     *     options: array<string, string>,
     *     is_active: bool,
     *     initial_stock: int
     * }  $variantData
     */
    private function createVariantWithStock(
        Organization $organization,
        Product $product,
        array $variantData,
        ?User $actor,
    ): ProductVariant {
        $sku = $variantData['sku'] !== null && trim($variantData['sku']) !== ''
            ? strtoupper(trim($variantData['sku']))
            : null;

        $variant = ProductVariant::query()->create([
            'organization_id' => $organization->id,
            'product_id' => $product->id,
            'sku' => $sku,
            'name' => $variantData['name'],
            'is_default' => $variantData['is_default'],
            'price_minor' => $variantData['price_minor'],
            'compare_at_price_minor' => $variantData['compare_at_price_minor'],
            'cost_price_minor' => $variantData['cost_price_minor'],
            'currency_code' => $organization->default_currency_code,
            'weight_grams' => $variantData['weight_grams'],
            'options' => $variantData['options'],
            'is_active' => $variantData['is_active'],
        ]);

        $inventoryItem = InventoryItem::query()->create([
            'organization_id' => $organization->id,
            'product_variant_id' => $variant->id,
            'physical_qty' => 0,
            'reserved_qty' => 0,
            'damaged_qty' => 0,
        ]);

        if ($variantData['initial_stock'] > 0) {
            $this->adjustStock->execute(
                inventoryItem: $inventoryItem,
                quantityDelta: $variantData['initial_stock'],
                type: StockMovementType::Received,
                actor: $actor,
                notes: 'Initial stock on product creation',
            );
        }

        return $variant;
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
