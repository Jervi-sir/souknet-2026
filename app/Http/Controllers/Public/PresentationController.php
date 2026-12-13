<?php

declare(strict_types=1);

namespace App\Http\Controllers\Public;

use App\Domains\Agents\Models\Agent;
use App\Domains\Businesses\Models\BusinessProfile;
use App\Domains\Customers\Models\Customer;
use App\Domains\Orders\Models\Order;
use App\Domains\Organizations\Models\Organization;
use App\Domains\Products\Models\Product;
use App\Domains\Stores\Models\Store;
use App\Http\Controllers\Controller;
use Inertia\Inertia;
use Inertia\Response;

class PresentationController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('presentation', [
            'metrics' => [
                'organizations' => Organization::query()->count(),
                'stores' => Store::query()->count(),
                'products' => Product::query()->count(),
                'agents' => Agent::query()->count(),
                'customers' => Customer::query()->count(),
                'orders' => Order::query()->count(),
                'directory' => BusinessProfile::query()->where('is_published', true)->count(),
                'marketplace' => Product::query()->where('is_marketplace_published', true)->count(),
            ],
        ]);
    }
}
