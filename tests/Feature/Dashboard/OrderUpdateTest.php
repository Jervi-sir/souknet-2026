<?php

declare(strict_types=1);

use App\Domains\Catalogs\Models\Commune;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Orders\Actions\CancelOrderAction;
use App\Domains\Orders\Actions\CreateOrderAction;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Products\Actions\CreateProductAction;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(CatalogSeeder::class);
});

it('shows product details and updates order cart items, customer info, and stock reservations', function (): void {
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Order Edit Org']);

    $productA = app(CreateProductAction::class)->execute($org, [
        'name' => 'Jacket Alpha',
        'price_minor' => 300000,
        'initial_stock' => 10,
    ]);
    $productB = app(CreateProductAction::class)->execute($org, [
        'name' => 'Shoes Beta',
        'price_minor' => 450000,
        'initial_stock' => 4,
    ]);

    $variantA = $productA->variants->firstOrFail();
    $variantB = $productB->variants->firstOrFail();

    $wilaya16 = Wilaya::query()->where('code', '16')->firstOrFail();
    $wilaya31 = Wilaya::query()->where('code', '31')->firstOrFail();
    $commune31 = Commune::query()->where('wilaya_id', $wilaya31->id)->first();

    $order = app(CreateOrderAction::class)->execute($org, [
        'customer_name' => 'Initial Client',
        'customer_phone' => '0550000001',
        'wilaya_id' => $wilaya16->id,
        'delivery_fee_minor' => 40000,
        'items' => [
            ['product_variant_id' => $variantA->id, 'quantity' => 2],
        ],
    ], $owner);

    expect($variantA->inventoryItem?->fresh()->reserved_qty)->toBe(2);

    $this->actingAs($owner)
        ->get("/dashboard/orders/{$order->ulid}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard/orders/show')
            ->where('canUpdate', true)
            ->has('order.items', 1)
            ->where('order.items.0.product_id', $productA->id)
            ->where('order.items.0.product_variant_id', $variantA->id)
            ->has('variants', 2)
            ->has('wilayas', 58)
        );

    $this->actingAs($owner)
        ->patch("/dashboard/orders/{$order->ulid}", [
            'customer_name' => 'Updated Client',
            'customer_phone' => '0550999888',
            'secondary_phone' => '0661223344',
            'wilaya_id' => $wilaya31->id,
            'commune_id' => $commune31?->id,
            'delivery_type' => 'desk',
            'desk_name' => 'Oran Centre — Stop Desk',
            'delivery_address' => 'Rue Emir Abdelkader',
            'delivery_fee_minor' => 50000,
            'discount_minor' => 20000,
            'notes' => 'Call after 18h',
            'items' => [
                ['product_variant_id' => $variantA->id, 'quantity' => 1],
                ['product_variant_id' => $variantB->id, 'quantity' => 2],
            ],
        ])
        ->assertRedirect();

    $order->refresh();
    $order->load('items', 'timelineEvents');

    // Subtotal = 1 * 300000 + 2 * 450000 = 1200000; -20000 + 50000 = 1230000
    expect($order->customer_name)->toBe('Updated Client')
        ->and($order->customer_phone)->toBe('0550999888')
        ->and($order->wilaya_id)->toBe($wilaya31->id)
        ->and($order->commune_id)->toBe($commune31?->id)
        ->and($order->metadata['secondary_phone'] ?? null)->toBe('0661223344')
        ->and($order->metadata['delivery_type'] ?? null)->toBe('desk')
        ->and($order->metadata['desk_name'] ?? null)->toBe('Oran Centre — Stop Desk')
        ->and($order->subtotal_minor)->toBe(1200000)
        ->and($order->discount_minor)->toBe(20000)
        ->and($order->delivery_fee_minor)->toBe(50000)
        ->and($order->total_minor)->toBe(1230000)
        ->and($order->notes)->toBe('Call after 18h')
        ->and($order->items)->toHaveCount(2)
        ->and($order->timelineEvents->pluck('event_type')->all())->toContain('order.updated');

    expect($variantA->inventoryItem?->fresh()->reserved_qty)->toBe(1)
        ->and($variantB->inventoryItem?->fresh()->reserved_qty)->toBe(2);

    // Insufficient stock rolls back cleanly and preserves previous reservations.
    $this->actingAs($owner)
        ->patch("/dashboard/orders/{$order->ulid}", [
            'customer_name' => 'Updated Client',
            'customer_phone' => '0550999888',
            'items' => [
                ['product_variant_id' => $variantB->id, 'quantity' => 99],
            ],
        ])
        ->assertSessionHasErrors('items');

    expect($variantA->inventoryItem?->fresh()->reserved_qty)->toBe(1)
        ->and($variantB->inventoryItem?->fresh()->reserved_qty)->toBe(2);
});

it('forbids updating cancelled orders or orders from another organization', function (): void {
    $owner = User::factory()->create();
    $otherUser = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Org One']);
    $otherOrg = app(CreateOrganizationAction::class)->execute($otherUser, ['name' => 'Org Two']);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Item One',
        'price_minor' => 150000,
        'initial_stock' => 5,
    ]);
    $variant = $product->variants->firstOrFail();

    $order = app(CreateOrderAction::class)->execute($org, [
        'customer_name' => 'Client A',
        'customer_phone' => '0550111222',
        'items' => [
            ['product_variant_id' => $variant->id, 'quantity' => 1],
        ],
    ], $owner);

    $this->actingAs($otherUser)
        ->patch("/dashboard/orders/{$order->ulid}", [
            'customer_name' => 'Hacked',
            'customer_phone' => '0550111222',
            'items' => [
                ['product_variant_id' => $variant->id, 'quantity' => 1],
            ],
        ])
        ->assertNotFound();

    app(CancelOrderAction::class)->execute($order, 'No longer needed', $owner);

    $this->actingAs($owner)
        ->patch("/dashboard/orders/{$order->ulid}", [
            'customer_name' => 'After Cancel',
            'customer_phone' => '0550111222',
            'items' => [
                ['product_variant_id' => $variant->id, 'quantity' => 1],
            ],
        ])
        ->assertForbidden();
});
