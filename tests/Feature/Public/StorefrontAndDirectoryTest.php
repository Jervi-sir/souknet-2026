<?php

declare(strict_types=1);

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Businesses\Enums\VerificationStatus;
use App\Domains\Businesses\Models\BusinessProfile;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Confirmation\Enums\ConfirmationMode;
use App\Domains\Confirmation\Models\ConfirmationTask;
use App\Domains\Inventory\Models\InventoryItem;
use App\Domains\Orders\Enums\OrderSource;
use App\Domains\Orders\Models\Order;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Products\Actions\CreateProductAction;
use App\Domains\Stores\Enums\StoreStatus;
use App\Domains\Stores\Models\Store;
use App\Models\User;
use Database\Seeders\CatalogSeeder;

test('business directory lists published profiles independently of storefronts and blocks self-verification', function () {
    $this->seed(CatalogSeeder::class);
    $algiers = Wilaya::query()->where('code', '16')->firstOrFail();

    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Kabyle Olive Mill']);

    // Merchant attempts to pass verification_status=verified — must be ignored (BR-05)
    $this->actingAs($owner)
        ->withSession([TenantContext::SESSION_KEY => $org->id])
        ->put(route('dashboard.business-profile.upsert'), [
            'name' => 'Kabyle Olive Mill',
            'slug' => 'kabyle-olive-mill',
            'tagline' => 'Cold-pressed olive oil manufacturer',
            'wilaya_id' => $algiers->id,
            'phone' => '0550123456',
            'is_published' => true,
            'verification_status' => 'verified',
        ])
        ->assertRedirect();

    $profile = BusinessProfile::query()->where('organization_id', $org->id)->firstOrFail();
    expect($profile->verification_status)->toBe(VerificationStatus::Unverified)
        ->and($profile->isVerified())->toBeFalse();

    // Public directory shows the published business and filters by wilaya
    $this->get(route('directory.index', ['wilaya' => $algiers->id, 'q' => 'Olive']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('businesses', 1)
            ->where('businesses.0.slug', 'kabyle-olive-mill')
            ->where('businesses.0.is_verified', false));

    $this->get(route('directory.show', $profile->slug))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('business.name', 'Kabyle Olive Mill')
            ->where('storefront', null));

    // Unpublishing hides the public profile (404)
    $profile->update(['is_published' => false]);
    $this->get(route('directory.show', $profile->slug))->assertNotFound();
});

test('public storefront cod checkout calculates prices server-side, reserves stock, enqueues confirmation, and preserves tracking when disabled', function () {
    $this->seed(CatalogSeeder::class);
    $algiers = Wilaya::query()->where('code', '16')->firstOrFail();

    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Casbah Goods']);
    $org->update([
        'settings' => [
            'confirmation' => ['mode' => ConfirmationMode::Merchant->value, 'max_attempts' => 3],
        ],
    ]);

    $store = Store::factory()->create([
        'organization_id' => $org->id,
        'subdomain' => 'casbah-goods',
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Handcrafted Bag',
        'price_minor' => 350000, // 3,500 DZD
        'initial_stock' => 5,
    ], $owner);

    $variant = $product->variants->firstOrFail();

    // Public storefront home & product pages render
    $this->get(route('storefront.home', $store->subdomain))->assertOk();
    $this->get(route('storefront.product', [$store->subdomain, $product->slug]))->assertOk();

    // Guest submits COD checkout with tampered price_minor=1 (must be ignored per BR-15)
    $response = $this->post(route('storefront.checkout', $store->subdomain), [
        'product_variant_id' => $variant->id,
        'quantity' => 2,
        'customer_name' => 'Lina Boudiaf',
        'customer_phone' => '0550778899',
        'wilaya_id' => $algiers->id,
        'delivery_address' => 'Hydra, Alger',
        'unit_price_minor' => 1,
        'total_minor' => 1,
    ]);

    $order = Order::query()->where('organization_id', $org->id)->firstOrFail();
    $response->assertRedirect(route('storefront.orders.track', [$store->subdomain, $order->ulid]));

    $inventory = InventoryItem::query()->where('product_variant_id', $variant->id)->firstOrFail();

    expect($order->source)->toBe(OrderSource::Storefront)
        ->and($order->store_id)->toBe($store->id)
        ->and($order->total_minor)->toBe(700000) // 2 x 3,500 DZD computed server-side
        ->and($inventory->reserved_qty)->toBe(2)
        ->and(ConfirmationTask::query()->where('order_id', $order->id)->exists())->toBeTrue();

    // Disabling the store hides storefront home (404) while preserving historical order tracking (BR-06)
    $store->update(['status' => StoreStatus::Disabled, 'is_published' => false]);

    $this->get(route('storefront.home', $store->subdomain))->assertNotFound();
    $this->get(route('storefront.orders.track', [$store->subdomain, $order->ulid]))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('order.reference', $order->reference)
            ->where('order.total_minor', 700000));
});
