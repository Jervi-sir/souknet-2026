<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Domains\Organizations\Models\Organization;
use App\Domains\Products\Enums\ProductStatus;
use App\Domains\Products\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    protected $model = Product::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = rtrim(fake()->unique()->sentence(3), '.');
        $slug = Str::slug($name).'-'.fake()->unique()->numberBetween(100, 9999);

        return [
            'ulid' => (string) Str::ulid(),
            'organization_id' => Organization::factory(),
            'name' => ucfirst($name),
            'slug' => $slug,
            'description' => fake()->sentence(),
            'status' => ProductStatus::Active,
            'is_marketplace_published' => false,
            'track_inventory' => true,
            'allow_overselling' => false,
            'metadata' => [],
        ];
    }
}
