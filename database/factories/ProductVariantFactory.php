<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Domains\Organizations\Models\Organization;
use App\Domains\Products\Models\Product;
use App\Domains\Products\Models\ProductVariant;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ProductVariant>
 */
class ProductVariantFactory extends Factory
{
    protected $model = ProductVariant::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'organization_id' => Organization::factory(),
            'product_id' => Product::factory(),
            'sku' => 'SKU-'.fake()->unique()->bothify('????-####'),
            'name' => 'Default',
            'is_default' => true,
            'price_minor' => fake()->numberBetween(1000, 15000) * 100,
            'compare_at_price_minor' => null,
            'currency_code' => 'DZD',
            'options' => [],
            'is_active' => true,
        ];
    }
}
