<?php

declare(strict_types=1);

use App\Domains\Businesses\Models\BusinessProfile;
use App\Domains\Orders\Models\Order;
use App\Domains\Organizations\Models\Organization;
use App\Domains\Products\Models\Product;
use App\Domains\Stores\Models\LandingPage;
use Database\Seeders\SouknetDemoSeeder;
use Inertia\Testing\AssertableInertia as Assert;

it('seeds the Algerian demo ecosystem idempotently and renders live homepage data', function (): void {
    // Run twice to verify full idempotency.
    $this->seed(SouknetDemoSeeder::class);
    $this->seed(SouknetDemoSeeder::class);

    expect(Organization::query()->count())->toBe(2)
        ->and(BusinessProfile::query()->count())->toBe(2)
        ->and(Product::query()->count())->toBe(6)
        ->and(LandingPage::query()->count())->toBe(2)
        ->and(Order::query()->count())->toBe(3);

    $this->get('/')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('welcome')
            ->where('stats.wilayas_count', 58)
            ->where('stats.businesses_count', 2)
            ->where('stats.marketplace_products_count', 6)
            ->has('featuredBusinesses', 2)
            ->has('featuredProducts', 4)
        );
});
