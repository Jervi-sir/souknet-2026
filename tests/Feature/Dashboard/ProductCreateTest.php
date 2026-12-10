<?php

declare(strict_types=1);

use App\Domains\Catalogs\Models\BusinessCategory;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Products\Enums\ProductStatus;
use App\Domains\Products\Models\Product;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(CatalogSeeder::class);
});

it('renders the create product page and creates a multi-variant product with category, pricing, weight, and stock', function (): void {
    Storage::fake('public');

    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Kabylie Apparel']);
    $category = BusinessCategory::query()->where('is_active', true)->firstOrFail();

    $this->actingAs($owner)
        ->get('/dashboard/products/create')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard/products/create')
            ->where('defaultCurrency', 'DZD')
            ->has('categories')
            ->has('statuses', 3)
            ->has('availableThemes', 6)
        );

    $image = UploadedFile::fake()->image('jacket.jpg', 600, 600);

    $this->actingAs($owner)
        ->post('/dashboard/products', [
            'name' => 'Leather Jacket',
            'description' => 'Full-grain Algerian leather jacket',
            'category_id' => $category->id,
            'status' => ProductStatus::Active->value,
            'price_minor' => 1200000,
            'compare_at_price_minor' => 1500000,
            'cost_price_minor' => 700000,
            'weight_grams' => 1250,
            'track_inventory' => true,
            'allow_overselling' => false,
            'is_marketplace_published' => true,
            'themes' => ['editorial', 'warm', 'luxury'],
            'image' => $image,
            'redirect_to' => 'index',
            'variants' => [
                [
                    'name' => 'M / Black',
                    'sku' => 'JKT-M-BLK',
                    'price_minor' => 1200000,
                    'compare_at_price_minor' => 1500000,
                    'cost_price_minor' => 700000,
                    'weight_grams' => 1200,
                    'initial_stock' => 7,
                    'options' => ['Size' => 'M', 'Color' => 'Black'],
                ],
                [
                    'name' => 'L / Brown',
                    'sku' => 'JKT-L-BRN',
                    'price_minor' => 1250000,
                    'compare_at_price_minor' => 1550000,
                    'cost_price_minor' => 720000,
                    'weight_grams' => 1350,
                    'initial_stock' => 5,
                    'options' => ['Size' => 'L', 'Color' => 'Brown'],
                ],
            ],
        ])
        ->assertRedirect('/dashboard/products');

    $product = Product::query()
        ->with('variants.inventoryItem')
        ->where('organization_id', $org->id)
        ->firstOrFail();

    expect($product->name)->toBe('Leather Jacket')
        ->and($product->category_id)->toBe($category->id)
        ->and($product->weight_grams)->toBe(1250)
        ->and($product->is_marketplace_published)->toBeTrue()
        ->and($product->themes())->toBe(['editorial', 'warm', 'luxury'])
        ->and($product->image_path)->not->toBeNull()
        ->and($product->variants)->toHaveCount(2);

    Storage::disk('public')->assertExists((string) $product->image_path);

    $firstVariant = $product->variants->firstWhere('sku', 'JKT-M-BLK');
    $secondVariant = $product->variants->firstWhere('sku', 'JKT-L-BRN');

    expect($firstVariant)->not->toBeNull()
        ->and($firstVariant->is_default)->toBeTrue()
        ->and($firstVariant->cost_price_minor)->toBe(700000)
        ->and($firstVariant->weight_grams)->toBe(1200)
        ->and($firstVariant->inventoryItem?->physical_qty)->toBe(7)
        ->and($secondVariant)->not->toBeNull()
        ->and($secondVariant->is_default)->toBeFalse()
        ->and($secondVariant->price_minor)->toBe(1250000)
        ->and($secondVariant->inventoryItem?->physical_qty)->toBe(5);

    // Products index aggregates stock across variants and reports variant count + category
    $this->actingAs($owner)
        ->get('/dashboard/products')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard/products/index')
            ->has('products', 1)
            ->where('products.0.variants_count', 2)
            ->where('products.0.available_qty', 12)
            ->where('products.0.category_name', $category->name_en)
        );
});

it('rejects duplicate SKUs across variants in the same product creation request', function (): void {
    $owner = User::factory()->create();
    app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Duplicate SKU Org']);

    $this->actingAs($owner)
        ->post('/dashboard/products', [
            'name' => 'Sneakers',
            'price_minor' => 500000,
            'variants' => [
                [
                    'name' => '41',
                    'sku' => 'SNK-01',
                    'price_minor' => 500000,
                ],
                [
                    'name' => '42',
                    'sku' => 'snk-01',
                    'price_minor' => 500000,
                ],
            ],
        ])
        ->assertSessionHasErrors(['variants.0.sku', 'variants.1.sku']);
});
