<?php

declare(strict_types=1);

use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Orders\Enums\OrderSource;
use App\Domains\Orders\Models\Order;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Organizations\Enums\OrganizationStatus;
use App\Domains\Products\Actions\CreateProductAction;
use App\Domains\Stores\Models\LandingPage;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(CatalogSeeder::class);
});

it('lists only marketplace-published active products from active organizations and supports COD checkout', function (): void {
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Atlas Craft']);

    $publishedProduct = app(CreateProductAction::class)->execute($org, [
        'name' => 'Leather Wallet',
        'price_minor' => 250000,
        'initial_stock' => 5,
    ]);
    $publishedProduct->update(['is_marketplace_published' => true]);

    $privateProduct = app(CreateProductAction::class)->execute($org, [
        'name' => 'Private Internal Item',
        'price_minor' => 100000,
        'initial_stock' => 5,
    ]);

    $suspendedOwner = User::factory()->create();
    $suspendedOrg = app(CreateOrganizationAction::class)->execute($suspendedOwner, ['name' => 'Suspended Shop']);
    $suspendedProduct = app(CreateProductAction::class)->execute($suspendedOrg, [
        'name' => 'Hidden Suspended Product',
        'price_minor' => 150000,
        'initial_stock' => 5,
    ]);
    $suspendedProduct->update(['is_marketplace_published' => true]);
    $suspendedOrg->update(['status' => OrganizationStatus::Suspended]);

    // Public marketplace index shows only the published active product.
    $this->get('/marketplace')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('marketplace/index')
            ->has('products', 1)
            ->where('products.0.ulid', $publishedProduct->ulid)
            ->where('products.0.name', 'Leather Wallet')
        );

    // Unpublished product returns 404 on marketplace detail.
    $this->get("/marketplace/{$privateProduct->ulid}")->assertNotFound();

    // Published product detail renders cleanly.
    $this->get("/marketplace/{$publishedProduct->ulid}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('marketplace/show')
            ->where('product.ulid', $publishedProduct->ulid)
        );

    $variant = $publishedProduct->variants()->firstOrFail();
    $wilaya = Wilaya::query()->where('code', '16')->firstOrFail();

    // COD checkout computes totals server-side and reserves stock.
    $response = $this->post("/marketplace/{$publishedProduct->ulid}/checkout", [
        'product_variant_id' => $variant->id,
        'quantity' => 2,
        'customer_name' => 'Karim Benali',
        'customer_phone' => '0550123456',
        'wilaya_id' => $wilaya->id,
        'delivery_address' => 'Hydra, Alger',
        // Attempted client tampering must be ignored:
        'total_minor' => 1,
        'price_minor' => 1,
    ]);

    $order = Order::query()->where('organization_id', $org->id)->firstOrFail();
    $response->assertRedirect(route('public.orders.track', $order->ulid));

    expect($order->source)->toBe(OrderSource::Marketplace)
        ->and($order->subtotal_minor)->toBe(500000)
        ->and($order->total_minor)->toBe(500000);

    $inventory = $variant->inventoryItem()->firstOrFail();
    expect($inventory->physical_qty)->toBe(5)
        ->and($inventory->reserved_qty)->toBe(2)
        ->and($inventory->availableQty())->toBe(3);

    // Public tracking link works without store subdomain.
    $this->get(route('public.orders.track', $order->ulid))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('storefront/order-tracking')
            ->where('order.reference', $order->reference)
            ->where('store.subdomain', '')
        );
});

it('creates campaign landing pages, applies server-side promo discount, and records UTM attribution on COD checkout', function (): void {
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Sahara Gear']);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Smart Watch Pro',
        'price_minor' => 800000,
        'initial_stock' => 10,
    ]);

    $this->actingAs($owner)
        ->withSession(['current_organization_id' => $org->id])
        ->post('/dashboard/landing-pages', [
            'product_id' => $product->id,
            'title' => 'Ramadan Watch Offer',
            'slug' => 'ramadan-watch-offer',
            'headline' => 'Get 25% Off Smart Watch Pro',
            'subheadline' => 'Cash on delivery across all 58 wilayas.',
            'promo_price_minor' => 600000,
            'benefits' => ['Free 24h confirmation', 'Pay on delivery'],
            'is_published' => true,
        ])
        ->assertRedirect();

    $landingPage = LandingPage::query()->where('slug', 'ramadan-watch-offer')->firstOrFail();

    // Public landing page renders with UTM params forwarded.
    $this->get('/lp/ramadan-watch-offer?utm_source=tiktok&utm_medium=cpc&utm_campaign=ramadan2026')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('storefront/landing-page')
            ->where('landingPage.effective_price_minor', 600000)
            ->where('utm.utm_source', 'tiktok')
            ->where('utm.utm_campaign', 'ramadan2026')
        );

    $wilaya = Wilaya::query()->where('code', '31')->firstOrFail();

    $response = $this->post('/lp/ramadan-watch-offer/checkout', [
        'quantity' => 2,
        'customer_name' => 'Amine Mansouri',
        'customer_phone' => '0661987654',
        'wilaya_id' => $wilaya->id,
        'delivery_address' => 'Oran Centre',
        'utm_source' => 'tiktok',
        'utm_medium' => 'cpc',
        'utm_campaign' => 'ramadan2026',
    ]);

    $order = Order::query()->where('organization_id', $org->id)->firstOrFail();
    $response->assertRedirect(route('public.orders.track', $order->ulid));

    expect($order->source)->toBe(OrderSource::LandingPage)
        ->and($order->subtotal_minor)->toBe(1600000)
        ->and($order->discount_minor)->toBe(400000)
        ->and($order->total_minor)->toBe(1200000)
        ->and($order->metadata['landing_page_slug'])->toBe('ramadan-watch-offer')
        ->and($order->metadata['utm_source'])->toBe('tiktok')
        ->and($order->metadata['utm_campaign'])->toBe('ramadan2026');

    // Unpublishing hides the landing page from public access.
    $this->actingAs($owner)
        ->withSession(['current_organization_id' => $org->id])
        ->patch("/dashboard/landing-pages/{$landingPage->slug}/toggle-publish")
        ->assertRedirect();

    $this->get('/lp/ramadan-watch-offer')->assertNotFound();
});

it('enforces cross-tenant isolation on landing pages and marketplace publishing toggles', function (): void {
    $ownerA = User::factory()->create();
    $orgA = app(CreateOrganizationAction::class)->execute($ownerA, ['name' => 'Tenant Alpha']);
    $productA = app(CreateProductAction::class)->execute($orgA, [
        'name' => 'Alpha Item',
        'price_minor' => 200000,
        'initial_stock' => 4,
    ]);

    $lpA = LandingPage::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $orgA->id,
        'product_id' => $productA->id,
        'slug' => 'alpha-promo',
        'title' => 'Alpha Promo',
        'headline' => 'Alpha Headline',
        'benefits' => [],
        'is_published' => true,
    ]);

    $ownerB = User::factory()->create();
    $orgB = app(CreateOrganizationAction::class)->execute($ownerB, ['name' => 'Tenant Beta']);

    // Org B cannot toggle publish on Org A's landing page.
    $this->actingAs($ownerB)
        ->withSession(['current_organization_id' => $orgB->id])
        ->patch("/dashboard/landing-pages/{$lpA->slug}/toggle-publish")
        ->assertNotFound();

    // Org B cannot toggle marketplace publishing on Org A's product.
    $this->actingAs($ownerB)
        ->withSession(['current_organization_id' => $orgB->id])
        ->patch("/dashboard/products/{$productA->ulid}/toggle-marketplace")
        ->assertNotFound();

    // Org B cannot create a landing page targeting Org A's product.
    $this->actingAs($ownerB)
        ->withSession(['current_organization_id' => $orgB->id])
        ->post('/dashboard/landing-pages', [
            'product_id' => $productA->id,
            'title' => 'Hijack Attempt',
            'slug' => 'hijack-attempt',
            'headline' => 'Should fail',
        ])
        ->assertStatus(422);
});
