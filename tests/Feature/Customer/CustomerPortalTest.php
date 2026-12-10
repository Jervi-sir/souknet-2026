<?php

declare(strict_types=1);

use App\Domains\Orders\Actions\CreateOrderAction;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Products\Actions\CreateProductAction;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

it('renders customer auth page for guests and requires auth for customer dashboard', function (): void {
    $this->get('/customer/auth')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('customer/auth'));

    $this->get('/customer/dashboard')->assertRedirect('/login');
});

it('registers a customer, links their COD orders by normalized phone, and supports login by phone or email', function (): void {
    $merchant = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($merchant, ['name' => 'Shopper Org']);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Shopper Sneakers',
        'price_minor' => 450000,
        'initial_stock' => 10,
    ]);
    $variant = $product->variants()->firstOrFail();

    app(CreateOrderAction::class)->execute($org, [
        'customer_name' => 'Samir Haddad',
        'customer_phone' => '0550 12 34 56',
        'items' => [
            ['product_variant_id' => $variant->id, 'quantity' => 1],
        ],
    ], $merchant);

    $this->post('/customer/auth/register', [
        'name' => 'Samir Haddad',
        'phone' => '+213550123456',
        'email' => 'samir@example.com',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
    ])->assertRedirect(route('customer.dashboard'));

    $customerUser = User::query()->where('email', 'samir@example.com')->firstOrFail();

    $this->actingAs($customerUser)
        ->get('/customer/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('customer/dashboard')
            ->has('orders', 1)
            ->where('stats.total_orders', 1)
        );

    auth()->logout();
    session()->flush();

    // Sign in using phone number
    $this->post('/customer/auth/login', [
        'identifier' => '0550 12 34 56',
        'password' => 'Password123!',
    ])->assertRedirect(route('customer.dashboard'));

    auth()->logout();
    session()->flush();

    // Sign in using email
    $this->post('/customer/auth/login', [
        'identifier' => 'samir@example.com',
        'password' => 'Password123!',
    ])->assertRedirect(route('customer.dashboard'));

    $this->actingAs($customerUser)
        ->patch('/customer/profile', [
            'name' => 'Samir H.',
            'phone' => '0661 99 88 77',
        ])
        ->assertRedirect();

    expect($customerUser->fresh()->normalized_phone)->toBe('+213661998877');
});
