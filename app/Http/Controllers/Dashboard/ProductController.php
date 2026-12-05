<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Products\Actions\CreateProductAction;
use App\Domains\Products\Enums\ProductStatus;
use App\Domains\Products\Models\Product;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function index(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('viewAny', Product::class);

        $products = Product::query()
            ->with(['variants.inventoryItem'])
            ->where('organization_id', $organization->id)
            ->orderByDesc('id')
            ->get()
            ->map(static function (Product $product): array {
                $defaultVariant = $product->variants->firstWhere('is_default', true) ?? $product->variants->first();
                $inventory = $defaultVariant?->inventoryItem;

                return [
                    'ulid' => $product->ulid,
                    'name' => $product->name,
                    'slug' => $product->slug,
                    'status' => $product->status->value,
                    'is_marketplace_published' => $product->is_marketplace_published,
                    'sku' => $defaultVariant?->sku,
                    'price_minor' => $defaultVariant->price_minor ?? 0,
                    'currency_code' => $defaultVariant->currency_code ?? 'DZD',
                    'physical_qty' => $inventory->physical_qty ?? 0,
                    'reserved_qty' => $inventory->reserved_qty ?? 0,
                    'available_qty' => $inventory?->availableQty() ?? 0,
                ];
            })
            ->all();

        return Inertia::render('dashboard/products/index', [
            'products' => $products,
            'canCreate' => Gate::allows('create', Product::class),
        ]);
    }

    public function store(
        Request $request,
        TenantContext $tenantContext,
        CreateProductAction $createProduct,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('create', Product::class);

        /** @var array{
         *     name: string,
         *     description?: string|null,
         *     sku?: string|null,
         *     price_minor: int,
         *     initial_stock?: int,
         *     track_inventory?: bool,
         *     allow_overselling?: bool
         * } $validated
         */
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:180'],
            'description' => ['nullable', 'string', 'max:5000'],
            'sku' => [
                'nullable',
                'string',
                'max:80',
                Rule::unique('product_variants', 'sku')->where('organization_id', $organization->id),
            ],
            'price_minor' => ['required', 'integer', 'min:0'],
            'initial_stock' => ['sometimes', 'integer', 'min:0'],
            'track_inventory' => ['sometimes', 'boolean'],
            'allow_overselling' => ['sometimes', 'boolean'],
        ]);

        $createProduct->execute($organization, $validated, $request->user());

        return back()->with('status', 'Product created.');
    }

    public function update(Request $request, Product $product, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($product->organization_id === $organization->id, 404);
        Gate::authorize('update', $product);

        /** @var array{name: string, price_minor: int, status?: string} $validated */
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:180'],
            'price_minor' => ['required', 'integer', 'min:0'],
            'status' => ['sometimes', 'string', Rule::in(array_map(static fn (ProductStatus $s): string => $s->value, ProductStatus::cases()))],
        ]);

        $product->update([
            'name' => trim($validated['name']),
            'status' => isset($validated['status']) ? ProductStatus::from($validated['status']) : $product->status,
        ]);

        $defaultVariant = $product->variants()->where('is_default', true)->first();
        $defaultVariant?->update(['price_minor' => $validated['price_minor']]);

        return back()->with('status', 'Product updated.');
    }

    public function toggleMarketplace(Product $product, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($product->organization_id === $organization->id, 404);
        Gate::authorize('update', $product);

        $product->update(['is_marketplace_published' => ! $product->is_marketplace_published]);

        return back()->with('status', $product->is_marketplace_published ? 'Published to Marketplace.' : 'Removed from Marketplace.');
    }
}
