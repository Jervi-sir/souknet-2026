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
use App\Domains\Stores\Enums\StoreStatus;
use App\Domains\Stores\Models\Store;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

/**
 * Public Storefront & mobile-first COD Checkout reusing central Products, Inventory, and Orders.
 */
class StorefrontController extends Controller
{
    public function home(string $subdomain): Response
    {
        $store = $this->resolvePublicStore($subdomain);

        $products = Product::query()
            ->with(['variants.inventoryItem'])
            ->where('organization_id', $store->organization_id)
            ->where('status', ProductStatus::Active)
            ->orderByDesc('id')
            ->limit(48)
            ->get()
            ->map(static function (Product $product): array {
                $variant = $product->variants->firstWhere('is_default', true) ?? $product->variants->first();
                $available = $variant?->inventoryItem?->availableQty() ?? 0;

                return [
                    'slug' => $product->slug,
                    'name' => $product->name,
                    'description' => $product->description,
                    'price_minor' => $variant->price_minor ?? 0,
                    'currency_code' => $variant->currency_code ?? 'DZD',
                    'in_stock' => ! $product->track_inventory || $product->allow_overselling || $available > 0,
                ];
            })
            ->all();

        return Inertia::render('storefront/home', [
            'store' => [
                'name' => $store->name,
                'subdomain' => $store->subdomain,
            ],
            'products' => $products,
        ]);
    }

    public function product(string $subdomain, string $productSlug): Response
    {
        $store = $this->resolvePublicStore($subdomain);

        $product = Product::query()
            ->with(['variants.inventoryItem'])
            ->where('organization_id', $store->organization_id)
            ->where('slug', $productSlug)
            ->where('status', ProductStatus::Active)
            ->firstOrFail();

        $variants = $product->variants
            ->where('is_active', true)
            ->values()
            ->map(static fn (ProductVariant $v): array => [
                'id' => $v->id,
                'name' => $v->name,
                'sku' => $v->sku,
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

        return Inertia::render('storefront/product', [
            'store' => [
                'name' => $store->name,
                'subdomain' => $store->subdomain,
            ],
            'product' => [
                'slug' => $product->slug,
                'name' => $product->name,
                'description' => $product->description,
                'track_inventory' => $product->track_inventory,
                'allow_overselling' => $product->allow_overselling,
                'variants' => $variants,
            ],
            'wilayas' => $wilayas,
        ]);
    }

    public function checkout(
        Request $request,
        string $subdomain,
        CreateOrderAction $createOrder,
    ): RedirectResponse {
        $store = $this->resolvePublicStore($subdomain);
        $organization = $store->organization;
        abort_if($organization === null, 404);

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

        // Never trust client-submitted prices or delivery fees (BR-15); CreateOrderAction computes totals server-side.
        try {
            $order = $createOrder->execute($organization, [
                'store_id' => $store->id,
                'source' => OrderSource::Storefront->value,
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

        return redirect()->route('storefront.orders.track', [
            'subdomain' => $store->subdomain,
            'order' => $order->ulid,
        ]);
    }

    public function trackOrder(string $subdomain, Order $order): Response
    {
        $store = Store::query()
            ->where('subdomain', $subdomain)
            ->firstOrFail();

        // Historical orders remain trackable even if store was later disabled (BR-06),
        // strictly verifying order belongs to this store & organization.
        abort_unless($order->store_id === $store->id && $order->organization_id === $store->organization_id, 404);

        $order->load(['items']);

        return Inertia::render('storefront/order-tracking', [
            'store' => [
                'name' => $store->name,
                'subdomain' => $store->subdomain,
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

    private function resolvePublicStore(string $subdomain): Store
    {
        $store = Store::query()
            ->with('organization')
            ->where('subdomain', $subdomain)
            ->where('status', StoreStatus::Active)
            ->where('is_published', true)
            ->whereHas('organization', static fn ($q) => $q->where('status', OrganizationStatus::Active))
            ->first();

        abort_if($store === null, 404);

        return $store;
    }
}
