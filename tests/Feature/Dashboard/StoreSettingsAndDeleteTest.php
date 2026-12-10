<?php

declare(strict_types=1);

use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Orders\Actions\CreateOrderAction;
use App\Domains\Orders\Enums\OrderSource;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Products\Actions\CreateProductAction;
use App\Domains\Stores\Enums\StoreStatus;
use App\Domains\Stores\Models\LandingPage;
use App\Domains\Stores\Models\Store;
use App\Domains\Stores\Models\StorefrontDesign;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(CatalogSeeder::class);
});

it('renders store settings, updates store identity, and deletes an empty store cleanly', function (): void {
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Sahara Commerce']);

    $store = Store::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $org->id,
        'name' => 'Initial Store',
        'slug' => 'initial-store',
        'subdomain' => 'initial-store',
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);

    StorefrontDesign::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $org->id,
        'store_id' => $store->id,
        'name' => 'Main Theme',
        'slug' => 'main-theme',
        'is_active' => true,
        'theme_preset' => 'editorial',
        'primary_color' => '#365C48',
        'sections' => StorefrontDesign::defaultSections($store->name),
    ]);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Dates Box',
        'price_minor' => 250000,
    ]);

    $landingPage = LandingPage::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $org->id,
        'store_id' => $store->id,
        'product_id' => $product->id,
        'title' => 'Ramadan Promo',
        'slug' => 'ramadan-promo',
        'headline' => 'Fresh Dates',
        'is_published' => true,
    ]);

    // Opening store from Organization Stores list redirects directly into Store View Dashboard
    $this->actingAs($owner)
        ->post('/dashboard/stores/switch', [
            'store_ulid' => $store->ulid,
            'enter_store' => true,
        ])
        ->assertRedirect('/dashboard');

    // View Store Settings inside Store View
    $this->actingAs($owner)
        ->get("/dashboard/stores/{$store->ulid}/settings")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard/stores/settings')
            ->where('store.ulid', $store->ulid)
            ->where('store.orders_count', 0)
            ->where('store.designs_count', 1)
            ->where('store.landing_pages_count', 1)
            ->where('canDelete', true)
        );

    // Update Store Name & Subdomain
    $this->actingAs($owner)
        ->patch("/dashboard/stores/{$store->ulid}", [
            'name' => 'Sahara Flagship',
            'subdomain' => 'sahara-flagship',
        ])
        ->assertRedirect();

    $store->refresh();
    expect($store->name)->toBe('Sahara Flagship')
        ->and($store->subdomain)->toBe('sahara-flagship');

    // Active store cannot be deleted until disabled first
    $this->actingAs($owner)
        ->delete("/dashboard/stores/{$store->ulid}")
        ->assertSessionHasErrors(['delete']);

    expect(Store::query()->whereKey($store->id)->exists())->toBeTrue();

    // Disable store first, then delete -> removes designs, detaches landing pages, deletes store
    $this->actingAs($owner)
        ->patch("/dashboard/stores/{$store->ulid}/toggle-status")
        ->assertRedirect();

    expect($store->fresh()->status)->toBe(StoreStatus::Disabled);

    $this->actingAs($owner)
        ->delete("/dashboard/stores/{$store->ulid}")
        ->assertRedirect('/dashboard/stores');

    expect(Store::query()->whereKey($store->id)->exists())->toBeFalse()
        ->and(StorefrontDesign::query()->where('store_id', $store->id)->exists())->toBeFalse()
        ->and($landingPage->fresh()->store_id)->toBeNull();
});

it('blocks deleting a store with historical orders and enforces cross-tenant isolation', function (): void {
    $ownerA = User::factory()->create();
    $orgA = app(CreateOrganizationAction::class)->execute($ownerA, ['name' => 'Org A']);

    $storeA = Store::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $orgA->id,
        'name' => 'Active Orders Store',
        'slug' => 'active-orders-store',
        'subdomain' => 'active-orders-store',
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);

    $product = app(CreateProductAction::class)->execute($orgA, [
        'name' => 'Jacket',
        'price_minor' => 500000,
        'initial_stock' => 10,
    ]);
    $variant = $product->variants()->firstOrFail();
    $wilaya = Wilaya::query()->where('code', '16')->firstOrFail();

    app(CreateOrderAction::class)->execute($orgA, [
        'store_id' => $storeA->id,
        'source' => OrderSource::Storefront->value,
        'customer_name' => 'Amine',
        'customer_phone' => '0550999888',
        'wilaya_id' => $wilaya->id,
        'items' => [['product_variant_id' => $variant->id, 'quantity' => 1]],
    ]);

    $this->actingAs($ownerA)
        ->delete("/dashboard/stores/{$storeA->ulid}")
        ->assertSessionHasErrors(['delete']);

    expect(Store::query()->whereKey($storeA->id)->exists())->toBeTrue();

    // Cross-tenant isolation: Org B cannot access, update, or delete Org A's store
    $ownerB = User::factory()->create();
    $orgB = app(CreateOrganizationAction::class)->execute($ownerB, ['name' => 'Org B']);

    $this->actingAs($ownerB)
        ->withSession(['active_organization_id' => $orgB->id])
        ->get("/dashboard/stores/{$storeA->ulid}/settings")
        ->assertNotFound();

    $this->actingAs($ownerB)
        ->withSession(['active_organization_id' => $orgB->id])
        ->patch("/dashboard/stores/{$storeA->ulid}", [
            'name' => 'Hijacked',
            'subdomain' => 'hijacked-store',
        ])
        ->assertNotFound();

    $this->actingAs($ownerB)
        ->withSession(['active_organization_id' => $orgB->id])
        ->delete("/dashboard/stores/{$storeA->ulid}")
        ->assertNotFound();
});
