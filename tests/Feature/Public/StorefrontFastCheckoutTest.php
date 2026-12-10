<?php

declare(strict_types=1);

use App\Domains\Catalogs\Models\Commune;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Orders\Models\Order;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Products\Actions\CreateProductAction;
use App\Domains\Stores\Enums\StoreStatus;
use App\Domains\Stores\Models\Store;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(CatalogSeeder::class);
});

it('renders fast COD checkout with wilayas, communes, and theme, and creates a multi-item desk order', function (): void {
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Jervi Sir']);

    $store = Store::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $org->id,
        'name' => 'Jervi Sir Store',
        'slug' => 'jervi-sir',
        'subdomain' => 'jervi-sir',
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Product 1',
        'price_minor' => 250000,
        'themes' => ['editorial', 'bold'],
        'variants' => [
            [
                'name' => 'M / Black',
                'sku' => 'P1-M-BLK',
                'price_minor' => 250000,
                'initial_stock' => 10,
            ],
            [
                'name' => 'L / White',
                'sku' => 'P1-L-WHT',
                'price_minor' => 270000,
                'initial_stock' => 8,
            ],
        ],
    ]);

    $variantM = $product->variants->firstWhere('sku', 'P1-M-BLK');
    $variantL = $product->variants->firstWhere('sku', 'P1-L-WHT');
    expect($variantM)->not->toBeNull()->and($variantL)->not->toBeNull();

    $wilaya = Wilaya::query()->where('code', '16')->firstOrFail();
    $commune = Commune::query()->where('wilaya_id', $wilaya->id)->first();

    $this->get("/s/{$store->subdomain}/products/{$product->slug}?theme=bold")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('storefront/product')
            ->where('product.active_theme', 'bold')
            ->has('product.variants', 2)
            ->has('wilayas', 58)
            ->has('communes')
        );

    $this->post("/s/{$store->subdomain}/checkout", [
        'first_name' => 'Karim',
        'last_name' => 'Benali',
        'customer_phone' => '0550123456',
        'secondary_phone' => '0661987654',
        'wilaya_id' => $wilaya->id,
        'commune_id' => $commune?->id,
        'delivery_type' => 'desk',
        'desk_name' => "{$wilaya->name_fr} Centre — Stop Desk",
        'items' => [
            ['product_variant_id' => $variantM->id, 'quantity' => 2],
            ['product_variant_id' => $variantL->id, 'quantity' => 1],
        ],
    ])->assertRedirect();

    $order = Order::query()
        ->with('items')
        ->where('store_id', $store->id)
        ->latest('id')
        ->firstOrFail();

    // Subtotal = 2 * 250000 + 1 * 270000 = 770000; Algiers Stop-Desk fee = 25000; Total = 795000
    expect($order->customer_name)->toBe('Karim Benali')
        ->and($order->wilaya_id)->toBe($wilaya->id)
        ->and($order->commune_id)->toBe($commune?->id)
        ->and($order->subtotal_minor)->toBe(770000)
        ->and($order->delivery_fee_minor)->toBe(25000)
        ->and($order->total_minor)->toBe(795000)
        ->and($order->metadata['delivery_type'] ?? null)->toBe('desk')
        ->and($order->metadata['secondary_phone'] ?? null)->toBe('0661987654')
        ->and($order->metadata['desk_name'] ?? null)->toBe("{$wilaya->name_fr} Centre — Stop Desk")
        ->and($order->items)->toHaveCount(2);

    expect($variantM->inventoryItem?->fresh()->reserved_qty)->toBe(2)
        ->and($variantL->inventoryItem?->fresh()->reserved_qty)->toBe(1);
});

it('allows authenticated organization members to preview unpublished storefront product pages while blocking guests and other users', function (): void {
    $owner = User::factory()->create();
    $otherUser = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Draft Org']);

    $store = Store::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $org->id,
        'name' => 'Draft Store',
        'slug' => 'draft-store',
        'subdomain' => 'draft-store',
        'status' => StoreStatus::Active,
        'is_published' => false,
    ]);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Product 1',
        'price_minor' => 250000,
        'initial_stock' => 5,
        'themes' => ['editorial'],
    ]);

    $variant = $product->variants->firstOrFail();
    $wilaya = Wilaya::query()->where('code', '16')->firstOrFail();
    $payload = [
        'first_name' => 'Amina',
        'last_name' => 'Khelifi',
        'customer_phone' => '0550112233',
        'wilaya_id' => $wilaya->id,
        'delivery_type' => 'home',
        'items' => [
            ['product_variant_id' => $variant->id, 'quantity' => 1],
        ],
    ];

    $this->get("/s/{$store->subdomain}/products/{$product->slug}?theme=editorial")
        ->assertNotFound();

    $this->post("/s/{$store->subdomain}/checkout", $payload)
        ->assertNotFound();

    $this->actingAs($otherUser)
        ->get("/s/{$store->subdomain}/products/{$product->slug}?theme=editorial")
        ->assertNotFound();

    $this->actingAs($owner)
        ->get("/s/{$store->subdomain}/products/{$product->slug}?theme=editorial")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('storefront/product')
            ->where('product.active_theme', 'editorial')
        );

    $this->actingAs($owner)
        ->post("/s/{$store->subdomain}/checkout", $payload)
        ->assertRedirect();

    expect(Order::query()->where('store_id', $store->id)->count())->toBe(1);
});
