<?php

declare(strict_types=1);

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Orders\Enums\OrderSource;
use App\Domains\Orders\Models\Order;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Products\Actions\CreateProductAction;
use App\Domains\Stores\Enums\IntegrationPlatform;
use App\Domains\Stores\Enums\StoreStatus;
use App\Domains\Stores\Models\Store;
use App\Domains\Stores\Models\StoreIntegration;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(CatalogSeeder::class);
});

it('creates store integrations, receives idempotent external webhooks, and supports test import', function (): void {
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Integrator Org']);

    $store = Store::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $org->id,
        'name' => 'Main Store',
        'slug' => 'main-store',
        'subdomain' => 'main-store',
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Connected Watch',
        'price_minor' => 550000,
        'sku' => 'WATCH-001',
        'initial_stock' => 20,
    ]);
    $variant = $product->variants()->firstOrFail();

    $this->actingAs($owner)
        ->withSession([TenantContext::STORE_SESSION_KEY => $store->id])
        ->post('/dashboard/integrations', [
            'platform' => IntegrationPlatform::Shopify->value,
            'name' => 'My Shopify Store',
            'external_store_url' => 'https://demo.myshopify.com',
            'default_product_variant_id' => $variant->id,
            'auto_enqueue_confirmation' => true,
        ])
        ->assertRedirect();

    $integration = StoreIntegration::query()->firstOrFail();
    expect($integration->organization_id)->toBe($org->id)
        ->and($integration->store_id)->toBe($store->id)
        ->and($integration->webhook_secret)->toStartWith('sk_wh_');

    $this->actingAs($owner)
        ->withSession([TenantContext::STORE_SESSION_KEY => $store->id])
        ->get('/dashboard/integrations')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard/integrations/index')
            ->has('integrations', 1)
        );

    $shopifyPayload = [
        'id' => '987654321',
        'email' => 'buyer@example.com',
        'shipping_address' => [
            'first_name' => 'Walid',
            'last_name' => 'Boudiaf',
            'phone' => '0550123456',
            'province' => 'Alger',
            'address1' => 'Bab El Oued',
        ],
        'shipping_lines' => [['price' => '450']],
        'line_items' => [
            ['sku' => 'WATCH-001', 'quantity' => 2],
        ],
    ];

    // Wrong secret rejected
    $this->postJson("/api/webhooks/integrations/{$integration->ulid}", $shopifyPayload, [
        'X-Souknet-Secret' => 'wrong-secret',
    ])->assertUnauthorized();

    // Valid secret imports order
    $this->postJson("/api/webhooks/integrations/{$integration->ulid}", $shopifyPayload, [
        'X-Souknet-Secret' => $integration->webhook_secret,
    ])->assertCreated()
        ->assertJson(['deduplicated' => false]);

    $order = Order::query()->where('store_id', $store->id)->firstOrFail();
    expect($order->source)->toBe(OrderSource::Api)
        ->and($order->customer_name)->toBe('Walid Boudiaf')
        ->and($order->external_reference)->toBe('shopify:987654321')
        ->and($order->delivery_fee_minor)->toBe(45000)
        ->and($integration->fresh()->orders_imported_count)->toBe(1);

    // Duplicate webhook is idempotent
    $this->postJson("/api/webhooks/integrations/{$integration->ulid}", $shopifyPayload, [
        'X-Souknet-Secret' => $integration->webhook_secret,
    ])->assertOk()
        ->assertJson(['deduplicated' => true, 'order_ulid' => $order->ulid]);

    expect(Order::query()->where('store_id', $store->id)->count())->toBe(1);

    // Test import button works from dashboard
    $this->actingAs($owner)
        ->withSession([TenantContext::STORE_SESSION_KEY => $store->id])
        ->post("/dashboard/integrations/{$integration->ulid}/test-import")
        ->assertRedirect();

    expect(Order::query()->where('store_id', $store->id)->count())->toBe(2);

    // Pausing integration blocks webhooks
    $this->actingAs($owner)
        ->withSession([TenantContext::STORE_SESSION_KEY => $store->id])
        ->patch("/dashboard/integrations/{$integration->ulid}/toggle")
        ->assertRedirect();

    $this->postJson("/api/webhooks/integrations/{$integration->ulid}", $shopifyPayload, [
        'X-Souknet-Secret' => $integration->webhook_secret,
    ])->assertForbidden();

    // Cross-tenant isolation
    $otherOwner = User::factory()->create();
    $otherOrg = app(CreateOrganizationAction::class)->execute($otherOwner, ['name' => 'Other Org']);

    $this->actingAs($otherOwner)
        ->withSession(['active_organization_id' => $otherOrg->id])
        ->delete("/dashboard/integrations/{$integration->ulid}")
        ->assertNotFound();
});

it('syncs existing orders from shopify, woocommerce, google sheets csv, and custom json api idempotently', function (): void {
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Sync Org']);

    $store = Store::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $org->id,
        'name' => 'Sync Store',
        'slug' => 'sync-store',
        'subdomain' => 'sync-store',
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Sync Item',
        'price_minor' => 200000,
        'sku' => 'SYNC-SKU',
        'initial_stock' => 50,
    ]);
    $variant = $product->variants()->firstOrFail();

    Http::fake([
        'https://shop.myshopify.com/admin/api/2025-01/orders.json*' => Http::response([
            'orders' => [
                [
                    'id' => 'SHP-501',
                    'shipping_address' => [
                        'first_name' => 'Ali',
                        'last_name' => 'Shopify',
                        'phone' => '0550100001',
                        'province' => 'Alger',
                        'address1' => 'Hydra',
                    ],
                    'shipping_lines' => [['price' => '400']],
                    'line_items' => [['sku' => 'SYNC-SKU', 'quantity' => 1]],
                ],
            ],
        ]),
        'https://woo.example.com/wp-json/wc/v3/orders*' => Http::response([
            [
                'id' => 'WOO-502',
                'billing' => [
                    'first_name' => 'Sara',
                    'last_name' => 'Woo',
                    'phone' => '0550100002',
                    'state' => 'Oran',
                    'address_1' => 'Centre',
                ],
                'shipping_total' => '500',
                'line_items' => [['sku' => 'SYNC-SKU', 'quantity' => 2]],
            ],
        ]),
        'https://docs.google.com/spreadsheets/d/SHEET123/export?format=csv*' => Http::response(
            "id,customer_name,customer_phone,wilaya,address,sku,quantity,delivery_fee_dzd\n"
            ."GS-503,Youssef Sheet,0550100003,16,El Biar,SYNC-SKU,1,400\n",
            200,
            ['Content-Type' => 'text/csv'],
        ),
        'https://api.custom.dz/orders*' => Http::response([
            'orders' => [
                [
                    'external_reference' => 'API-504',
                    'customer_name' => 'Lina Custom',
                    'customer_phone' => '0550100004',
                    'wilaya_code' => '16',
                    'delivery_fee_dzd' => 350,
                    'items' => [['sku' => 'SYNC-SKU', 'quantity' => 1]],
                ],
            ],
        ]),
    ]);

    $integrations = [
        [
            'platform' => IntegrationPlatform::Shopify,
            'name' => 'Shopify Sync',
            'external_store_url' => 'https://shop.myshopify.com',
            'api_key' => 'shpat_test_token',
            'api_secret' => null,
        ],
        [
            'platform' => IntegrationPlatform::WooCommerce,
            'name' => 'Woo Sync',
            'external_store_url' => 'https://woo.example.com',
            'api_key' => 'ck_test',
            'api_secret' => 'cs_test',
        ],
        [
            'platform' => IntegrationPlatform::GoogleSheets,
            'name' => 'Sheets Sync',
            'external_store_url' => 'https://docs.google.com/spreadsheets/d/SHEET123/edit#gid=0',
            'api_key' => null,
            'api_secret' => null,
        ],
        [
            'platform' => IntegrationPlatform::CustomWebhook,
            'name' => 'Custom API Sync',
            'external_store_url' => 'https://api.custom.dz/orders',
            'api_key' => 'bearer_test',
            'api_secret' => null,
        ],
    ];

    foreach ($integrations as $config) {
        $int = StoreIntegration::query()->create([
            'organization_id' => $org->id,
            'store_id' => $store->id,
            'platform' => $config['platform'],
            'name' => $config['name'],
            'external_store_url' => $config['external_store_url'],
            'api_key' => $config['api_key'],
            'api_secret' => $config['api_secret'],
            'default_product_variant_id' => $variant->id,
            'is_active' => true,
            'auto_enqueue_confirmation' => true,
        ]);

        // First sync imports 1 order
        $this->actingAs($owner)
            ->withSession([TenantContext::STORE_SESSION_KEY => $store->id])
            ->post("/dashboard/integrations/{$int->ulid}/sync")
            ->assertRedirect();

        // Second sync is idempotent (0 duplicates)
        $this->actingAs($owner)
            ->withSession([TenantContext::STORE_SESSION_KEY => $store->id])
            ->post("/dashboard/integrations/{$int->ulid}/sync")
            ->assertRedirect();

        expect($int->fresh()->orders_imported_count)->toBe(1);
    }

    expect(Order::query()->where('store_id', $store->id)->count())->toBe(4);
});
