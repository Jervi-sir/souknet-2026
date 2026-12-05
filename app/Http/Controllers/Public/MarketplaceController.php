<?php

declare(strict_types=1);

namespace App\Http\Controllers\Public;

use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Inventory\Exceptions\InsufficientStockException;
use App\Domains\Orders\Actions\CreateOrderAction;
use App\Domains\Orders\Enums\OrderSource;
use App\Domains\Orders\Models\Order;
use App\Domains\Orders\Models\OrderItem;
use App\Domains\Organizations\Enums\OrganizationStatus;
use App\Domains\Products\Enums\ProductStatus;
use App\Domains\Products\Models\Product;
use App\Domains\Products\Models\ProductVariant;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

/**
 * Public multi-merchant Marketplace reusing central Products, Inventory, and Orders (UD-09).
 */
class MarketplaceController extends Controller
{
    public function index(Request $request): Response
    {
        $search = is_string($request->query('q')) ? trim($request->query('q')) : '';
        $sort = is_string($request->query('sort')) ? $request->query('sort') : 'newest';

        $products = Product::query()
            ->with(['organization:id,name', 'variants.inventoryItem'])
            ->where('status', ProductStatus::Active)
            ->where('is_marketplace_published', true)
            ->whereHas('organization', static fn ($q) => $q->where('status', OrganizationStatus::Active))
            ->when($search !== '', static function ($q) use ($search): void {
                $q->where(static function ($sub) use ($search): void {
                    $sub->where('name', 'ilike', "%{$search}%")
                        ->orWhere('description', 'ilike', "%{$search}%");
                });
            })
            ->orderByDesc('id')
            ->limit(60)
            ->get()
            ->map(static function (Product $p): array {
                $variant = $p->variants->firstWhere('is_default', true) ?? $p->variants->first();
                $available = $variant?->inventoryItem?->availableQty() ?? 0;

                return [
                    'ulid' => $p->ulid,
                    'name' => $p->name,
                    'description' => $p->description,
                    'merchant_name' => $p->organization->name ?? '',
                    'price_minor' => $variant->price_minor ?? 0,
                    'currency_code' => $variant->currency_code ?? 'DZD',
                    'in_stock' => ! $p->track_inventory || $p->allow_overselling || $available > 0,
                ];
            });

        if ($sort === 'price_asc') {
            $products = $products->sortBy('price_minor')->values();
        } elseif ($sort === 'price_desc') {
            $products = $products->sortByDesc('price_minor')->values();
        }

        return Inertia::render('marketplace/index', [
            'products' => $products->all(),
            'filters' => ['q' => $search, 'sort' => $sort],
        ]);
    }

    public function show(Product $product): Response
    {
        abort_unless($product->status === ProductStatus::Active && $product->is_marketplace_published, 404);
        $product->loadMissing(['organization', 'variants.inventoryItem']);
        abort_unless($product->organization !== null && $product->organization->isActive(), 404);

        $variants = $product->variants
            ->where('is_active', true)
            ->values()
            ->map(static fn (ProductVariant $v): array => [
                'id' => $v->id,
                'name' => $v->name,
                'price_minor' => $v->price_minor,
                'currency_code' => $v->currency_code,
                'available_qty' => $v->inventoryItem?->availableQty() ?? 0,
            ])
            ->all();

        $wilayas = Wilaya::query()
            ->where('is_active', true)
            ->orderBy('code')
            ->get(['id', 'code', 'name_fr'])
            ->map(static fn (Wilaya $w): array => ['id' => $w->id, 'label' => "{$w->code} - {$w->name_fr}"])
            ->all();

        return Inertia::render('marketplace/show', [
            'product' => [
                'ulid' => $product->ulid,
                'name' => $product->name,
                'description' => $product->description,
                'merchant_name' => $product->organization->name,
                'variants' => $variants,
            ],
            'wilayas' => $wilayas,
        ]);
    }

    public function checkout(
        Request $request,
        Product $product,
        CreateOrderAction $createOrder,
    ): RedirectResponse {
        abort_unless($product->status === ProductStatus::Active && $product->is_marketplace_published, 404);
        $product->loadMissing('organization');
        $organization = $product->organization;
        abort_unless($organization !== null && $organization->isActive(), 404);

        /** @var array{
         *     product_variant_id: int,
         *     quantity: int,
         *     customer_name: string,
         *     customer_phone: string,
         *     wilaya_id: int,
         *     delivery_address?: string|null
         * } $validated
         */
        $validated = $request->validate([
            'product_variant_id' => ['required', 'integer'],
            'quantity' => ['required', 'integer', 'min:1', 'max:50'],
            'customer_name' => ['required', 'string', 'min:2', 'max:140'],
            'customer_phone' => ['required', 'string', 'min:8', 'max:32'],
            'wilaya_id' => ['required', 'integer', 'exists:wilayas,id'],
            'delivery_address' => ['nullable', 'string', 'max:500'],
        ]);

        // Ensure chosen variant belongs to this exact marketplace product.
        $variantBelongsToProduct = ProductVariant::query()
            ->where('id', $validated['product_variant_id'])
            ->where('product_id', $product->id)
            ->where('organization_id', $organization->id)
            ->exists();

        abort_unless($variantBelongsToProduct, 422, 'Invalid product variant selected.');

        try {
            $order = $createOrder->execute($organization, [
                'source' => OrderSource::Marketplace->value,
                'customer_name' => $validated['customer_name'],
                'customer_phone' => $validated['customer_phone'],
                'wilaya_id' => $validated['wilaya_id'],
                'delivery_address' => $validated['delivery_address'] ?? null,
                'delivery_fee_minor' => 0,
                'items' => [[
                    'product_variant_id' => $validated['product_variant_id'],
                    'quantity' => $validated['quantity'],
                ]],
            ]);
        } catch (InsufficientStockException|InvalidArgumentException $e) {
            return back()->withErrors(['quantity' => $e->getMessage()]);
        }

        return redirect()->route('public.orders.track', $order->ulid);
    }

    public function trackOrder(Order $order): Response
    {
        $order->load(['items', 'organization:id,name']);

        return Inertia::render('storefront/order-tracking', [
            'store' => [
                'name' => $order->organization->name ?? 'Souknet',
                'subdomain' => '',
            ],
            'order' => [
                'ulid' => $order->ulid,
                'reference' => $order->reference,
                'status' => $order->status->value,
                'confirmation_status' => $order->confirmation_status->value,
                'fulfillment_status' => $order->fulfillment_status->value,
                'delivery_status' => $order->delivery_status->value,
                'customer_name' => $order->customer_name,
                'wilaya_name' => $order->wilaya_name,
                'subtotal_minor' => $order->subtotal_minor,
                'delivery_fee_minor' => $order->delivery_fee_minor,
                'total_minor' => $order->total_minor,
                'currency_code' => $order->currency_code,
                'created_at' => $order->created_at?->toIso8601String(),
                'items' => $order->items->map(static fn (OrderItem $i): array => [
                    'id' => $i->id,
                    'product_name' => $i->product_name,
                    'variant_name' => $i->variant_name,
                    'quantity' => $i->quantity,
                    'line_total_minor' => $i->line_total_minor,
                    'currency_code' => $i->currency_code,
                ])->all(),
            ],
        ]);
    }
}
