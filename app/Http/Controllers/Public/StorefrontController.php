<?php

declare(strict_types=1);

namespace App\Http\Controllers\Public;

use App\Domains\Catalogs\Models\Commune;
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
use App\Domains\Stores\Models\StorefrontDesign;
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
    public function home(Request $request, string $subdomain): Response
    {
        $store = $this->resolvePublicStore($subdomain, allowUnpublishedForOrgMember: true);
        $designSlug = is_string($request->query('design')) ? trim($request->query('design')) : '';

        $design = $designSlug !== ''
            ? StorefrontDesign::query()
                ->where('store_id', $store->id)
                ->where('slug', $designSlug)
                ->first()
            : null;

        if ($design === null) {
            $design = StorefrontDesign::query()
                ->where('store_id', $store->id)
                ->where('is_active', true)
                ->first();
        }

        if ($design !== null) {
            $design->increment('views_count');
            $request->session()->put("storefront_design:{$store->id}", $design->id);
        }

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
                    'image_url' => $product->imageUrl(),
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
            'design' => $design !== null ? [
                'ulid' => $design->ulid,
                'slug' => $design->slug,
                'theme_preset' => $design->theme_preset,
                'primary_color' => $design->primary_color,
                'sections' => $design->sections,
            ] : null,
            'products' => $products,
        ]);
    }

    public function product(Request $request, string $subdomain, string $productSlug): Response
    {
        $store = $this->resolvePublicStore($subdomain, allowUnpublishedForOrgMember: true);

        $product = Product::query()
            ->with(['variants.inventoryItem'])
            ->where('organization_id', $store->organization_id)
            ->where('slug', $productSlug)
            ->where('status', ProductStatus::Active)
            ->firstOrFail();

        $themes = $product->themes();
        $requestedTheme = is_string($request->query('theme')) ? trim($request->query('theme')) : '';
        $activeTheme = $requestedTheme !== '' && in_array($requestedTheme, $themes, true)
            ? $requestedTheme
            : $themes[0];

        $variants = $product->variants
            ->where('is_active', true)
            ->values()
            ->map(static fn (ProductVariant $v): array => [
                'id' => $v->id,
                'name' => $v->name,
                'sku' => $v->sku,
                'price_minor' => $v->price_minor,
                'compare_at_price_minor' => $v->compare_at_price_minor,
                'currency_code' => $v->currency_code,
                'available_qty' => $v->inventoryItem?->availableQty() ?? 0,
            ])
            ->all();

        $wilayas = Wilaya::query()
            ->where('is_active', true)
            ->orderBy('code')
            ->get(['id', 'code', 'name_fr'])
            ->map(function (Wilaya $w): array {
                return [
                    'id' => $w->id,
                    'code' => $w->code,
                    'label' => "{$w->code} - {$w->name_fr}",
                    'home_fee_minor' => $this->resolveDeliveryFeeMinor($w->code, 'home'),
                    'desk_fee_minor' => $this->resolveDeliveryFeeMinor($w->code, 'desk'),
                    'desks' => [
                        "{$w->name_fr} Centre — Stop Desk",
                        "{$w->name_fr} Gare / Relay Hub",
                    ],
                ];
            })
            ->all();

        $communes = Commune::query()
            ->where('is_active', true)
            ->orderBy('name_fr')
            ->get(['id', 'wilaya_id', 'name_fr'])
            ->map(static fn (Commune $c): array => [
                'id' => $c->id,
                'wilaya_id' => $c->wilaya_id,
                'label' => $c->name_fr,
            ])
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
                'image_url' => $product->imageUrl(),
                'weight_grams' => $product->weight_grams,
                'themes' => $themes,
                'active_theme' => $activeTheme,
                'track_inventory' => $product->track_inventory,
                'allow_overselling' => $product->allow_overselling,
                'variants' => $variants,
            ],
            'wilayas' => $wilayas,
            'communes' => $communes,
        ]);
    }

    public function checkout(
        Request $request,
        string $subdomain,
        CreateOrderAction $createOrder,
    ): RedirectResponse {
        $store = $this->resolvePublicStore($subdomain, allowUnpublishedForOrgMember: true);
        $organization = $store->organization;
        abort_if($organization === null, 404);

        /** @var array{
         *     product_variant_id?: int|null,
         *     quantity?: int|null,
         *     items?: list<array{product_variant_id: int, quantity: int}>,
         *     customer_name?: string|null,
         *     first_name?: string|null,
         *     last_name?: string|null,
         *     customer_phone: string,
         *     secondary_phone?: string|null,
         *     wilaya_id: int,
         *     commune_id?: int|null,
         *     delivery_type?: string|null,
         *     desk_name?: string|null,
         *     delivery_address?: string|null,
         *     notes?: string|null
         * } $validated
         */
        $validated = $request->validate([
            'product_variant_id' => ['required_without:items', 'nullable', 'integer'],
            'quantity' => ['required_without:items', 'nullable', 'integer', 'min:1', 'max:50'],
            'items' => ['sometimes', 'array', 'min:1', 'max:25'],
            'items.*.product_variant_id' => ['required_with:items', 'integer'],
            'items.*.quantity' => ['required_with:items', 'integer', 'min:1', 'max:50'],
            'customer_name' => ['required_without:first_name', 'nullable', 'string', 'min:2', 'max:140'],
            'first_name' => ['required_without:customer_name', 'nullable', 'string', 'min:2', 'max:80'],
            'last_name' => ['required_without:customer_name', 'nullable', 'string', 'min:2', 'max:80'],
            'customer_phone' => ['required', 'string', 'min:8', 'max:32'],
            'secondary_phone' => ['nullable', 'string', 'min:8', 'max:32'],
            'wilaya_id' => ['required', 'integer', 'exists:wilayas,id'],
            'commune_id' => ['nullable', 'integer', 'exists:communes,id'],
            'delivery_type' => ['nullable', 'string', 'in:home,desk'],
            'desk_name' => ['required_if:delivery_type,desk', 'nullable', 'string', 'max:180'],
            'delivery_address' => ['nullable', 'string', 'max:500'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $firstName = isset($validated['first_name']) ? trim($validated['first_name']) : '';
        $lastName = isset($validated['last_name']) ? trim($validated['last_name']) : '';
        $fullName = $firstName !== '' || $lastName !== ''
            ? trim("{$firstName} {$lastName}")
            : trim((string) ($validated['customer_name'] ?? ''));

        $items = [];
        if (isset($validated['items']) && $validated['items'] !== []) {
            foreach ($validated['items'] as $line) {
                $items[] = [
                    'product_variant_id' => (int) $line['product_variant_id'],
                    'quantity' => (int) $line['quantity'],
                ];
            }
        } elseif (isset($validated['product_variant_id'], $validated['quantity'])) {
            $items[] = [
                'product_variant_id' => (int) $validated['product_variant_id'],
                'quantity' => (int) $validated['quantity'],
            ];
        }

        $wilaya = Wilaya::query()->find((int) $validated['wilaya_id']);
        $deliveryType = $validated['delivery_type'] ?? null;
        $deliveryFeeMinor = ($wilaya !== null && $deliveryType !== null)
            ? $this->resolveDeliveryFeeMinor($wilaya->code, $deliveryType)
            : 0;

        $deliveryAddress = $deliveryType === 'desk'
            ? trim((string) ($validated['desk_name'] ?? 'Stop-Desk Pickup'))
            : ($validated['delivery_address'] ?? null);

        // Never trust client-submitted prices or delivery fees (BR-15); CreateOrderAction computes totals server-side.
        try {
            $order = $createOrder->execute($organization, [
                'store_id' => $store->id,
                'source' => OrderSource::Storefront->value,
                'customer_name' => $fullName,
                'customer_phone' => $validated['customer_phone'],
                'wilaya_id' => (int) $validated['wilaya_id'],
                'commune_id' => isset($validated['commune_id']) ? (int) $validated['commune_id'] : null,
                'delivery_address' => $deliveryAddress,
                'delivery_fee_minor' => $deliveryFeeMinor,
                'notes' => $validated['notes'] ?? null,
                'metadata' => array_filter([
                    'first_name' => $firstName !== '' ? $firstName : null,
                    'last_name' => $lastName !== '' ? $lastName : null,
                    'secondary_phone' => isset($validated['secondary_phone']) && trim($validated['secondary_phone']) !== ''
                        ? trim($validated['secondary_phone'])
                        : null,
                    'delivery_type' => $deliveryType,
                    'desk_name' => $deliveryType === 'desk' ? $deliveryAddress : null,
                ], static fn (mixed $v): bool => $v !== null),
                'items' => $items,
            ]);
        } catch (InsufficientStockException|InvalidArgumentException $e) {
            return back()->withErrors(['quantity' => $e->getMessage()]);
        }

        $attributedDesignId = $request->session()->get("storefront_design:{$store->id}");
        $attributedDesign = is_int($attributedDesignId) || is_numeric($attributedDesignId)
            ? StorefrontDesign::query()->where('store_id', $store->id)->whereKey((int) $attributedDesignId)->first()
            : StorefrontDesign::query()->where('store_id', $store->id)->where('is_active', true)->first();

        if ($attributedDesign !== null) {
            $attributedDesign->increment('orders_count');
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

    private function resolvePublicStore(string $subdomain, bool $allowUnpublishedForOrgMember = false): Store
    {
        $store = Store::query()
            ->with('organization')
            ->where('subdomain', $subdomain)
            ->where('status', StoreStatus::Active)
            ->whereHas('organization', static fn ($q) => $q->where('status', OrganizationStatus::Active))
            ->first();

        abort_if($store === null, 404);

        if (! $store->is_published) {
            if (! $allowUnpublishedForOrgMember) {
                abort(404);
            }

            $user = request()->user();
            abort_if(
                $user === null || $store->organization === null || $user->activeMembershipFor($store->organization) === null,
                404,
            );
        }

        return $store;
    }

    private function resolveDeliveryFeeMinor(string $wilayaCode, string $deliveryType): int
    {
        if ($wilayaCode === '16') {
            return $deliveryType === 'desk' ? 25000 : 40000;
        }

        return $deliveryType === 'desk' ? 40000 : 60000;
    }
}
