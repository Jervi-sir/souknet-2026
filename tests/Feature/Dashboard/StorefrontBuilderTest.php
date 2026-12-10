<?php

declare(strict_types=1);

use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Products\Actions\CreateProductAction;
use App\Domains\Stores\Enums\StoreStatus;
use App\Domains\Stores\Models\Store;
use App\Domains\Stores\Models\StorefrontDesign;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(CatalogSeeder::class);
});

it('creates multiple storefront design variants, updates sections, and switches the active live design', function (): void {
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Atelier Kabylie']);

    $store = Store::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $org->id,
        'name' => 'Kabylie Boutique',
        'slug' => 'kabylie-boutique',
        'subdomain' => 'kabylie-boutique',
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);

    // First design auto-activates because store has no active design yet
    $this->actingAs($owner)
        ->post('/dashboard/storefront-builder', [
            'store_id' => $store->id,
            'name' => 'Editorial Launch',
            'theme_preset' => 'editorial',
            'primary_color' => '#365C48',
        ])
        ->assertRedirect();

    $designA = StorefrontDesign::query()->where('store_id', $store->id)->firstOrFail();
    expect($designA->is_active)->toBeTrue()
        ->and($designA->slug)->toBe('editorial-launch');

    // Second design defaults to inactive variant for A/B testing
    $this->actingAs($owner)
        ->post('/dashboard/storefront-builder', [
            'store_id' => $store->id,
            'name' => 'Bold Promo Variant',
            'theme_preset' => 'bold',
            'primary_color' => '#C2410C',
        ])
        ->assertRedirect();

    $designB = StorefrontDesign::query()->where('slug', 'bold-promo-variant')->firstOrFail();
    expect($designB->is_active)->toBeFalse();

    // Update Design B sections and colors
    $updatedSections = StorefrontDesign::defaultSections($store->name);
    $updatedSections['hero']['headline'] = 'Ramadan Express Drop';
    $updatedSections['catalog']['columns'] = 4;

    $this->actingAs($owner)
        ->put("/dashboard/storefront-builder/{$designB->ulid}", [
            'name' => 'Bold Promo V2',
            'theme_preset' => 'warm',
            'primary_color' => '#B45309',
            'sections' => $updatedSections,
        ])
        ->assertRedirect();

    $designB->refresh();
    expect($designB->name)->toBe('Bold Promo V2')
        ->and($designB->theme_preset)->toBe('warm')
        ->and($designB->primary_color)->toBe('#B45309')
        ->and($designB->sections['hero']['headline'])->toBe('Ramadan Express Drop')
        ->and($designB->sections['catalog']['columns'])->toBe(4);

    // Activate Design B -> atomically deactivates Design A
    $this->actingAs($owner)
        ->patch("/dashboard/storefront-builder/{$designB->ulid}/activate")
        ->assertRedirect();

    expect($designA->fresh()->is_active)->toBeFalse()
        ->and($designB->fresh()->is_active)->toBeTrue();
});

it('tracks views and COD order conversions per storefront design variant via query parameter', function (): void {
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Oran Commerce']);

    $store = Store::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $org->id,
        'name' => 'Oran Shop',
        'slug' => 'oran-shop',
        'subdomain' => 'oran-shop',
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Leather Wallet',
        'price_minor' => 350000,
        'initial_stock' => 25,
    ]);
    $variant = $product->variants()->firstOrFail();
    $wilaya = Wilaya::query()->where('code', '31')->firstOrFail();

    $designA = StorefrontDesign::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $org->id,
        'store_id' => $store->id,
        'name' => 'Default Live',
        'slug' => 'default-live',
        'is_active' => true,
        'theme_preset' => 'editorial',
        'primary_color' => '#365C48',
        'sections' => StorefrontDesign::defaultSections($store->name),
    ]);

    $designB = StorefrontDesign::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $org->id,
        'store_id' => $store->id,
        'name' => 'TikTok Test',
        'slug' => 'tiktok-test',
        'is_active' => false,
        'theme_preset' => 'bold',
        'primary_color' => '#1D4ED8',
        'sections' => StorefrontDesign::defaultSections($store->name),
    ]);

    // Default storefront visit increments Design A
    $this->get("/s/{$store->subdomain}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('storefront/home')
            ->where('design.slug', 'default-live')
        );

    // Explicit ?design=tiktok-test visit renders & increments Design B and attributes checkout to it
    $this->get("/s/{$store->subdomain}?design=tiktok-test")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('storefront/home')
            ->where('design.slug', 'tiktok-test')
        );

    $this->post("/s/{$store->subdomain}/checkout", [
        'product_variant_id' => $variant->id,
        'quantity' => 1,
        'customer_name' => 'Karim Benali',
        'customer_phone' => '0550123456',
        'wilaya_id' => $wilaya->id,
        'delivery_address' => 'Rue Larbi Ben Mhidi, Oran',
    ])->assertRedirect();

    expect($designA->fresh()->views_count)->toBe(1)
        ->and($designA->fresh()->orders_count)->toBe(0)
        ->and($designB->fresh()->views_count)->toBe(1)
        ->and($designB->fresh()->orders_count)->toBe(1);

    // Dashboard builder index reflects live views, orders, and conversion rate
    $this->actingAs($owner)
        ->get('/dashboard/storefront-builder')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard/storefront-builder/index')
            ->has('designs', 2)
            ->where('designs.0.slug', 'default-live')
            ->where('designs.0.views_count', 1)
            ->where('designs.0.orders_count', 0)
            ->where('designs.1.slug', 'tiktok-test')
            ->where('designs.1.views_count', 1)
            ->where('designs.1.orders_count', 1)
            ->where('designs.1.conversion_rate', 100)
        );
});

it('enforces strict tenant isolation on storefront builder actions', function (): void {
    $ownerA = User::factory()->create();
    $orgA = app(CreateOrganizationAction::class)->execute($ownerA, ['name' => 'Tenant A']);
    $storeA = Store::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $orgA->id,
        'name' => 'Store A',
        'slug' => 'store-a',
        'subdomain' => 'store-a',
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);
    $designA = StorefrontDesign::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $orgA->id,
        'store_id' => $storeA->id,
        'name' => 'Secret Design A',
        'slug' => 'secret-design-a',
        'is_active' => true,
        'theme_preset' => 'editorial',
        'primary_color' => '#365C48',
        'sections' => StorefrontDesign::defaultSections($storeA->name),
    ]);

    $ownerB = User::factory()->create();
    $orgB = app(CreateOrganizationAction::class)->execute($ownerB, ['name' => 'Tenant B']);

    $this->actingAs($ownerB)
        ->withSession(['active_organization_id' => $orgB->id])
        ->get("/dashboard/storefront-builder/{$designA->ulid}/edit")
        ->assertNotFound();

    $this->actingAs($ownerB)
        ->withSession(['active_organization_id' => $orgB->id])
        ->put("/dashboard/storefront-builder/{$designA->ulid}", [
            'name' => 'Hijacked',
            'theme_preset' => 'bold',
            'primary_color' => '#000000',
            'sections' => StorefrontDesign::defaultSections('Hijacked'),
        ])
        ->assertNotFound();

    $this->actingAs($ownerB)
        ->withSession(['active_organization_id' => $orgB->id])
        ->patch("/dashboard/storefront-builder/{$designA->ulid}/activate")
        ->assertNotFound();

    $this->actingAs($ownerB)
        ->withSession(['active_organization_id' => $orgB->id])
        ->post('/dashboard/storefront-builder', [
            'store_id' => $storeA->id,
            'name' => 'Cross Tenant Variant',
        ])
        ->assertStatus(422);
});
