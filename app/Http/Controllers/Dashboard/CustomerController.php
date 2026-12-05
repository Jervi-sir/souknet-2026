<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Customers\Actions\FindOrCreateCustomerAction;
use App\Domains\Customers\Models\Customer;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class CustomerController extends Controller
{
    public function index(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('viewAny', Customer::class);

        $customers = Customer::query()
            ->with('wilaya:id,code,name_fr')
            ->where('organization_id', $organization->id)
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(static fn (Customer $customer): array => [
                'ulid' => $customer->ulid,
                'full_name' => $customer->full_name,
                'phone' => $customer->phone,
                'normalized_phone' => $customer->normalized_phone,
                'email' => $customer->email,
                'wilaya' => $customer->wilaya !== null ? "{$customer->wilaya->code} - {$customer->wilaya->name_fr}" : null,
                'address_line' => $customer->address_line,
            ])
            ->all();

        $wilayas = Wilaya::query()
            ->where('is_active', true)
            ->orderBy('code')
            ->get(['id', 'code', 'name_fr'])
            ->map(static fn (Wilaya $w): array => [
                'id' => $w->id,
                'label' => "{$w->code} - {$w->name_fr}",
            ])
            ->all();

        return Inertia::render('dashboard/customers/index', [
            'customers' => $customers,
            'wilayas' => $wilayas,
            'canCreate' => Gate::allows('create', Customer::class),
        ]);
    }

    public function store(
        Request $request,
        TenantContext $tenantContext,
        FindOrCreateCustomerAction $findOrCreateCustomer,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('create', Customer::class);

        /** @var array{
         *     full_name: string,
         *     phone: string,
         *     email?: string|null,
         *     wilaya_id?: int|null,
         *     address_line?: string|null
         * } $validated
         */
        $validated = $request->validate([
            'full_name' => ['required', 'string', 'min:2', 'max:140'],
            'phone' => ['required', 'string', 'min:8', 'max:32'],
            'email' => ['nullable', 'email', 'max:180'],
            'wilaya_id' => ['nullable', 'integer', 'exists:wilayas,id'],
            'address_line' => ['nullable', 'string', 'max:500'],
        ]);

        $findOrCreateCustomer->execute($organization, $validated);

        return back()->with('status', 'Customer saved.');
    }
}
