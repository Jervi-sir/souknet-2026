<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Catalogs\Models\BusinessCategory;
use App\Domains\Organizations\Models\Organization;
use App\Domains\Products\Actions\CreateProductAction;
use App\Domains\Products\Enums\ProductStatus;
use App\Domains\Products\Models\Product;
use App\Domains\Products\Models\ProductVariant;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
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
            ->with(['category:id,name_en', 'variants.inventoryItem'])
            ->where('organization_id', $organization->id)
            ->orderByDesc('id')
            ->get()
            ->map(static function (Product $product): array {
                $defaultVariant = $product->variants->firstWhere('is_default', true) ?? $product->variants->first();
                $physicalQty = $product->variants->sum(static fn (ProductVariant $v): int => $v->inventoryItem->physical_qty ?? 0);
                $reservedQty = $product->variants->sum(static fn (ProductVariant $v): int => $v->inventoryItem->reserved_qty ?? 0);
                $availableQty = $product->variants->sum(static fn (ProductVariant $v): int => $v->inventoryItem?->availableQty() ?? 0);

                return [
                    'ulid' => $product->ulid,
                    'name' => $product->name,
                    'slug' => $product->slug,
                    'category_name' => $product->category?->name_en,
                    'status' => $product->status->value,
                    'is_marketplace_published' => $product->is_marketplace_published,
                    'image_url' => $product->imageUrl(),
                    'sku' => $defaultVariant?->sku,
                    'price_minor' => $defaultVariant->price_minor ?? 0,
                    'currency_code' => $defaultVariant->currency_code ?? 'DZD',
                    'variants_count' => $product->variants->count(),
                    'physical_qty' => (int) $physicalQty,
                    'reserved_qty' => (int) $reservedQty,
                    'available_qty' => (int) $availableQty,
                ];
            })
            ->all();

        return Inertia::render('dashboard/products/index', [
            'products' => $products,
            'canCreate' => Gate::allows('create', Product::class),
        ]);
    }

    public function create(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('create', Product::class);

        return Inertia::render('dashboard/products/create', [
            'product' => null,
            ...$this->sharedFormProps($organization),
        ]);
    }

    public function edit(Product $product, TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($product->organization_id === $organization->id, 404);
        Gate::authorize('update', $product);

        $product->load(['variants.inventoryItem']);
        $defaultVariant = $product->variants->firstWhere('is_default', true) ?? $product->variants->first();
        $physicalQty = $product->variants->sum(static fn (ProductVariant $v): int => $v->inventoryItem->physical_qty ?? 0);
        $reservedQty = $product->variants->sum(static fn (ProductVariant $v): int => $v->inventoryItem->reserved_qty ?? 0);
        $availableQty = $product->variants->sum(static fn (ProductVariant $v): int => $v->inventoryItem?->availableQty() ?? 0);

        return Inertia::render('dashboard/products/edit', [
            'product' => [
                'ulid' => $product->ulid,
                'name' => $product->name,
                'slug' => $product->slug,
                'description' => $product->description ?? '',
                'category_id' => $product->category_id,
                'status' => $product->status->value,
                'is_marketplace_published' => $product->is_marketplace_published,
                'track_inventory' => $product->track_inventory,
                'allow_overselling' => $product->allow_overselling,
                'weight_grams' => $product->weight_grams,
                'themes' => $product->themes(),
                'image_url' => $product->imageUrl(),
                'sku' => $defaultVariant->sku ?? '',
                'price_minor' => $defaultVariant->price_minor ?? 0,
                'compare_at_price_minor' => $defaultVariant?->compare_at_price_minor,
                'cost_price_minor' => $defaultVariant?->cost_price_minor,
                'currency_code' => $defaultVariant->currency_code ?? $organization->default_currency_code,
                'physical_qty' => (int) $physicalQty,
                'reserved_qty' => (int) $reservedQty,
                'available_qty' => (int) $availableQty,
                'variants' => $product->variants->map(static fn (ProductVariant $v): array => [
                    'id' => $v->id,
                    'name' => $v->name,
                    'sku' => $v->sku,
                    'price_minor' => $v->price_minor,
                    'weight_grams' => $v->weight_grams,
                    'available_qty' => $v->inventoryItem?->availableQty() ?? 0,
                ])->values()->all(),
                'updated_at' => $product->updated_at?->diffForHumans(),
            ],
            ...$this->sharedFormProps($organization),
        ]);
    }

    /**
     * @return array{
     *     categories: array<int, array{id: int, label: string}>,
     *     statuses: list<string>,
     *     availableThemes: list<array{code: string, label: string, description: string, swatch: string}>,
     *     defaultCurrency: string
     * }
     */
    private function sharedFormProps(Organization $organization): array
    {
        $categories = BusinessCategory::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name_en')
            ->get(['id', 'name_en'])
            ->map(static fn (BusinessCategory $category): array => [
                'id' => $category->id,
                'label' => $category->name_en,
            ])
            ->values()
            ->all();

        return [
            'categories' => $categories,
            'statuses' => array_map(
                static fn (ProductStatus $status): string => $status->value,
                ProductStatus::cases(),
            ),
            'availableThemes' => Product::themeOptions(),
            'defaultCurrency' => $organization->default_currency_code,
        ];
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
         *     category_id?: int|null,
         *     sku?: string|null,
         *     price_minor: int,
         *     compare_at_price_minor?: int|null,
         *     cost_price_minor?: int|null,
         *     weight_grams?: int|null,
         *     initial_stock?: int,
         *     track_inventory?: bool,
         *     allow_overselling?: bool,
         *     is_marketplace_published?: bool,
         *     status?: string,
         *     themes?: array<int, string>,
         *     redirect_to?: string|null,
         *     variants?: array<int, array{
         *         name: string,
         *         sku?: string|null,
         *         price_minor: int,
         *         compare_at_price_minor?: int|null,
         *         cost_price_minor?: int|null,
         *         weight_grams?: int|null,
         *         initial_stock?: int,
         *         options?: array<string, string>,
         *         is_active?: bool
         *     }>
         * } $validated
         */
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:180'],
            'description' => ['nullable', 'string', 'max:5000'],
            'category_id' => ['nullable', 'integer', 'exists:business_categories,id'],
            'sku' => [
                'nullable',
                'string',
                'max:80',
                Rule::unique('product_variants', 'sku')->where('organization_id', $organization->id),
            ],
            'price_minor' => ['required', 'integer', 'min:0'],
            'compare_at_price_minor' => ['nullable', 'integer', 'min:0'],
            'cost_price_minor' => ['nullable', 'integer', 'min:0'],
            'weight_grams' => ['nullable', 'integer', 'min:0', 'max:1000000'],
            'initial_stock' => ['sometimes', 'integer', 'min:0'],
            'track_inventory' => ['sometimes', 'boolean'],
            'allow_overselling' => ['sometimes', 'boolean'],
            'is_marketplace_published' => ['sometimes', 'boolean'],
            'status' => ['sometimes', 'string', Rule::in(array_map(static fn (ProductStatus $s): string => $s->value, ProductStatus::cases()))],
            'themes' => ['sometimes', 'array', 'max:6'],
            'themes.*' => ['string', Rule::in(array_keys(Product::AVAILABLE_THEMES))],
            'image' => ['nullable', 'image', 'max:2048'],
            'redirect_to' => ['nullable', 'string', Rule::in(['index'])],
            'variants' => ['sometimes', 'array', 'max:50'],
            'variants.*.name' => ['required_with:variants', 'string', 'min:1', 'max:120'],
            'variants.*.sku' => [
                'nullable',
                'string',
                'max:80',
                'distinct:ignore_case',
                Rule::unique('product_variants', 'sku')->where('organization_id', $organization->id),
            ],
            'variants.*.price_minor' => ['required_with:variants', 'integer', 'min:0'],
            'variants.*.compare_at_price_minor' => ['nullable', 'integer', 'min:0'],
            'variants.*.cost_price_minor' => ['nullable', 'integer', 'min:0'],
            'variants.*.weight_grams' => ['nullable', 'integer', 'min:0', 'max:1000000'],
            'variants.*.initial_stock' => ['sometimes', 'integer', 'min:0'],
            'variants.*.options' => ['sometimes', 'array'],
            'variants.*.options.*' => ['string', 'max:80'],
            'variants.*.is_active' => ['sometimes', 'boolean'],
        ]);

        $product = $createProduct->execute($organization, $validated, $request->user());

        $imageFile = $request->file('image');
        if ($imageFile instanceof UploadedFile) {
            $path = $imageFile->store("products/{$organization->id}", 'public');
            if ($path !== false) {
                $product->update(['image_path' => $path]);
            }
        }

        if (($validated['redirect_to'] ?? null) === 'index') {
            return redirect()
                ->route('dashboard.products.index')
                ->with('status', 'Product created.');
        }

        return back()->with('status', 'Product created.');
    }

    public function update(Request $request, Product $product, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($product->organization_id === $organization->id, 404);
        Gate::authorize('update', $product);

        $defaultVariant = $product->variants()->where('is_default', true)->first()
            ?? $product->variants()->first();

        $skuUniqueRule = Rule::unique('product_variants', 'sku')
            ->where('organization_id', $organization->id);

        if ($defaultVariant !== null) {
            $skuUniqueRule = $skuUniqueRule->ignore($defaultVariant->id);
        }

        /** @var array{
         *     name: string,
         *     description?: string|null,
         *     category_id?: int|null,
         *     sku?: string|null,
         *     price_minor: int,
         *     compare_at_price_minor?: int|null,
         *     cost_price_minor?: int|null,
         *     weight_grams?: int|null,
         *     status?: string,
         *     is_marketplace_published?: bool,
         *     track_inventory?: bool,
         *     allow_overselling?: bool,
         *     themes?: array<int, string>,
         *     remove_image?: bool
         * } $validated
         */
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:180'],
            'description' => ['nullable', 'string', 'max:5000'],
            'category_id' => ['nullable', 'integer', 'exists:business_categories,id'],
            'sku' => ['nullable', 'string', 'max:80', $skuUniqueRule],
            'price_minor' => ['required', 'integer', 'min:0'],
            'compare_at_price_minor' => ['nullable', 'integer', 'min:0'],
            'cost_price_minor' => ['nullable', 'integer', 'min:0'],
            'weight_grams' => ['nullable', 'integer', 'min:0', 'max:1000000'],
            'status' => ['sometimes', 'string', Rule::in(array_map(static fn (ProductStatus $s): string => $s->value, ProductStatus::cases()))],
            'is_marketplace_published' => ['sometimes', 'boolean'],
            'track_inventory' => ['sometimes', 'boolean'],
            'allow_overselling' => ['sometimes', 'boolean'],
            'themes' => ['sometimes', 'array', 'max:6'],
            'themes.*' => ['string', Rule::in(array_keys(Product::AVAILABLE_THEMES))],
            'image' => ['nullable', 'image', 'max:2048'],
            'remove_image' => ['sometimes', 'boolean'],
        ]);

        $imagePath = $product->image_path;
        $imageFile = $request->file('image');

        if ($imageFile instanceof UploadedFile) {
            $newPath = $imageFile->store("products/{$organization->id}", 'public');
            if ($newPath !== false) {
                if ($imagePath !== null && $imagePath !== '') {
                    Storage::disk('public')->delete($imagePath);
                }
                $imagePath = $newPath;
            }
        } elseif (($validated['remove_image'] ?? false) === true) {
            if ($imagePath !== null && $imagePath !== '') {
                Storage::disk('public')->delete($imagePath);
            }
            $imagePath = null;
        }

        $metadata = $product->metadata;
        if (array_key_exists('themes', $validated)) {
            $themes = array_values(array_unique(array_filter(
                $validated['themes'],
                static fn (string $code): bool => array_key_exists($code, Product::AVAILABLE_THEMES),
            )));
            $metadata['themes'] = $themes !== [] ? $themes : ['editorial'];
        }

        $product->update([
            'name' => trim($validated['name']),
            'description' => array_key_exists('description', $validated)
                ? ($validated['description'] !== null && trim($validated['description']) !== '' ? trim($validated['description']) : null)
                : $product->description,
            'category_id' => array_key_exists('category_id', $validated)
                ? ($validated['category_id'] !== null ? (int) $validated['category_id'] : null)
                : $product->category_id,
            'status' => isset($validated['status']) ? ProductStatus::from($validated['status']) : $product->status,
            'is_marketplace_published' => array_key_exists('is_marketplace_published', $validated)
                ? (bool) $validated['is_marketplace_published']
                : $product->is_marketplace_published,
            'track_inventory' => array_key_exists('track_inventory', $validated)
                ? (bool) $validated['track_inventory']
                : $product->track_inventory,
            'allow_overselling' => array_key_exists('allow_overselling', $validated)
                ? (bool) $validated['allow_overselling']
                : $product->allow_overselling,
            'weight_grams' => array_key_exists('weight_grams', $validated)
                ? ($validated['weight_grams'] !== null ? (int) $validated['weight_grams'] : null)
                : $product->weight_grams,
            'image_path' => $imagePath,
            'metadata' => $metadata,
        ]);

        if ($defaultVariant !== null) {
            $variantUpdate = ['price_minor' => (int) $validated['price_minor']];
            if (array_key_exists('compare_at_price_minor', $validated)) {
                $variantUpdate['compare_at_price_minor'] = $validated['compare_at_price_minor'] !== null
                    ? (int) $validated['compare_at_price_minor']
                    : null;
            }
            if (array_key_exists('cost_price_minor', $validated)) {
                $variantUpdate['cost_price_minor'] = $validated['cost_price_minor'] !== null
                    ? (int) $validated['cost_price_minor']
                    : null;
            }
            if (array_key_exists('weight_grams', $validated)) {
                $variantUpdate['weight_grams'] = $validated['weight_grams'] !== null
                    ? (int) $validated['weight_grams']
                    : null;
            }
            if (array_key_exists('sku', $validated)) {
                $variantUpdate['sku'] = $validated['sku'] !== null && trim($validated['sku']) !== ''
                    ? trim($validated['sku'])
                    : null;
            }
            $defaultVariant->update($variantUpdate);
        }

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
