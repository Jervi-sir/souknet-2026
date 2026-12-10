<?php

declare(strict_types=1);

use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Orders\Actions\CreateOrderAction;
use App\Domains\Orders\Enums\OrderSource;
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

it('scopes dashboard analytics and orders to the selected store and supports switching to all stores', function (): void {
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Multi-Brand Org']);

    $storeA = Store::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $org->id,
        'name' => 'Algiers Store',
        'slug' => 'algiers-store',
        'subdomain' => 'algiers-store',
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);

    $storeB = Store::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $org->id,
        'name' => 'Oran Store',
        'slug' => 'oran-store',
        'subdomain' => 'oran-store',
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Classic Bag',
        'price_minor' => 400000,
        'initial_stock' => 20,
    ]);
    $variant = $product->variants()->firstOrFail();
    $wilaya = Wilaya::query()->where('code', '16')->firstOrFail();

    app(CreateOrderAction::class)->execute($org, [
        'store_id' => $storeA->id,
        'source' => OrderSource::Storefront->value,
        'customer_name' => 'Buyer A',
        'customer_phone' => '0550111111',
        'wilaya_id' => $wilaya->id,
        'items' => [['product_variant_id' => $variant->id, 'quantity' => 1]],
    ]);

    app(CreateOrderAction::class)->execute($org, [
        'store_id' => $storeB->id,
        'source' => OrderSource::Storefront->value,
        'customer_name' => 'Buyer B',
        'customer_phone' => '0550222222',
        'wilaya_id' => $wilaya->id,
        'items' => [['product_variant_id' => $variant->id, 'quantity' => 2]],
    ]);

    // Auto-selects first active store (Store A): sees only Buyer A's 400000 DZD order
    $this->actingAs($owner)
        ->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('tenancy.currentStore.ulid', $storeA->ulid)
            ->where('analytics.orders.total', 1)
            ->where('analytics.finance.gross_cod_minor', 400000)
        );

    // Switch to Store B: sees only Buyer B's 800000 DZD order
    $this->actingAs($owner)
        ->post('/dashboard/stores/switch', ['store_ulid' => $storeB->ulid])
        ->assertRedirect();

    $this->actingAs($owner)
        ->get('/dashboard/orders')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('tenancy.currentStore.ulid', $storeB->ulid)
            ->has('orders', 1)
            ->where('orders.0.customer_name', 'Buyer B')
        );

    // Switch to All Stores: sees both orders combined (1200000 minor)
    $this->actingAs($owner)
        ->post('/dashboard/stores/switch', ['store_ulid' => 'all'])
        ->assertRedirect();

    $this->actingAs($owner)
        ->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('tenancy.currentStore', null)
            ->where('analytics.orders.total', 2)
            ->where('analytics.finance.gross_cod_minor', 1200000)
        );
});

it('prevents switching to a store owned by another organization', function (): void {
    $ownerA = User::factory()->create();
    $orgA = app(CreateOrganizationAction::class)->execute($ownerA, ['name' => 'Org A']);

    $ownerB = User::factory()->create();
    $orgB = app(CreateOrganizationAction::class)->execute($ownerB, ['name' => 'Org B']);

    $storeB = Store::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $orgB->id,
        'name' => 'Secret Store B',
        'slug' => 'secret-store-b',
        'subdomain' => 'secret-store-b',
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);

    $this->actingAs($ownerA)
        ->withSession(['active_organization_id' => $orgA->id])
        ->post('/dashboard/stores/switch', ['store_ulid' => $storeB->ulid])
        ->assertNotFound();
});
