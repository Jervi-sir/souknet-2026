<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Catalogs\Models\Commune;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Inventory\Exceptions\InsufficientStockException;
use App\Domains\Orders\Actions\CancelOrderAction;
use App\Domains\Orders\Actions\CreateOrderAction;
use App\Domains\Orders\Actions\UpdateFulfillmentStatusAction;
use App\Domains\Orders\Actions\UpdateOrderAction;
use App\Domains\Orders\Enums\FulfillmentStatus;
use App\Domains\Orders\Models\Order;
use App\Domains\Orders\Models\OrderItem;
use App\Domains\Orders\Models\OrderTimelineEvent;
use App\Domains\Products\Models\ProductVariant;
use App\Domains\Stores\Models\Store;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class OrderController extends Controller
{
    public function index(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        $storeId = $tenantContext->storeId();
        Gate::authorize('viewAny', Order::class);

        $orders = Order::query()
            ->where('organization_id', $organization->id)
            ->when($storeId !== null, static fn ($q) => $q->where('store_id', $storeId))
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(static fn (Order $order): array => [
                'ulid' => $order->ulid,
                'reference' => $order->reference,
                'source' => $order->source->value,
                'status' => $order->status->value,
                'confirmation_status' => $order->confirmation_status->value,
                'fulfillment_status' => $order->fulfillment_status->value,
                'delivery_status' => $order->delivery_status->value,
                'customer_name' => $order->customer_name,
                'customer_phone' => $order->customer_phone,
                'wilaya_name' => $order->wilaya_name,
                'total_minor' => $order->total_minor,
                'currency_code' => $order->currency_code,
                'created_at' => $order->created_at?->toIso8601String(),
            ])
            ->all();

        return Inertia::render('dashboard/orders/index', [
            'orders' => $orders,
            'canCreate' => Gate::allows('create', Order::class),
        ]);
    }

    public function create(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('create', Order::class);

        $stores = Store::query()
            ->where('organization_id', $organization->id)
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(static fn (Store $s): array => ['id' => $s->id, 'name' => $s->name])
            ->all();

        $variants = ProductVariant::query()
            ->with(['product:id,name,track_inventory', 'inventoryItem:id,product_variant_id,physical_qty,reserved_qty'])
            ->where('organization_id', $organization->id)
            ->where('is_active', true)
            ->orderBy('id')
            ->get()
            ->map(static fn (ProductVariant $v): array => [
                'id' => $v->id,
                'label' => ($v->product->name ?? 'Product').($v->is_default ? '' : " — {$v->name}"),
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
            ->map(static fn (Wilaya $w): array => [
                'id' => $w->id,
                'code' => $w->code,
                'label' => "{$w->code} - {$w->name_fr}",
                'home_fee_minor' => $w->code === '16' ? 40000 : 60000,
                'desk_fee_minor' => $w->code === '16' ? 25000 : 40000,
                'desks' => [
                    "{$w->name_fr} Centre — Stop Desk",
                    "{$w->name_fr} Gare / Relay Hub",
                ],
            ])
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

        return Inertia::render('dashboard/orders/create', [
            'stores' => $stores,
            'variants' => $variants,
            'wilayas' => $wilayas,
            'communes' => $communes,
        ]);
    }

    public function store(
        Request $request,
        TenantContext $tenantContext,
        CreateOrderAction $createOrder,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('create', Order::class);

        /** @var array{
         *     store_id?: int|null,
         *     customer_name: string,
         *     customer_phone: string,
         *     customer_email?: string|null,
         *     wilaya_id?: int|null,
         *     commune_id?: int|null,
         *     delivery_type?: string|null,
         *     desk_name?: string|null,
         *     delivery_address?: string|null,
         *     delivery_fee_minor?: int,
         *     discount_minor?: int,
         *     notes?: string|null,
         *     items: list<array{product_variant_id: int, quantity: int}>
         * } $validated
         */
        $validated = $request->validate([
            'store_id' => ['nullable', 'integer'],
            'customer_name' => ['required', 'string', 'min:2', 'max:140'],
            'customer_phone' => ['required', 'string', 'min:8', 'max:32'],
            'customer_email' => ['nullable', 'email', 'max:180'],
            'wilaya_id' => ['nullable', 'integer', 'exists:wilayas,id'],
            'commune_id' => ['nullable', 'integer', 'exists:communes,id'],
            'delivery_type' => ['nullable', 'string', Rule::in(['home', 'desk'])],
            'desk_name' => ['nullable', 'string', 'max:255'],
            'delivery_address' => ['nullable', 'string', 'max:500'],
            'delivery_fee_minor' => ['sometimes', 'integer', 'min:0'],
            'discount_minor' => ['sometimes', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_variant_id' => ['required', 'integer'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:1000'],
        ]);

        $deliveryType = $validated['delivery_type'] ?? 'home';
        $metadata = array_filter([
            'delivery_type' => $deliveryType,
            'desk_name' => $deliveryType === 'desk' ? ($validated['desk_name'] ?? null) : null,
        ], static fn (mixed $v): bool => $v !== null);

        try {
            $order = $createOrder->execute($organization, [
                ...$validated,
                'delivery_address' => $deliveryType === 'desk'
                    ? ($validated['desk_name'] ?? null)
                    : ($validated['delivery_address'] ?? null),
                'metadata' => $metadata,
            ], $request->user());
        } catch (InsufficientStockException|InvalidArgumentException $e) {
            return back()->withErrors(['items' => $e->getMessage()]);
        }

        return redirect()
            ->route('dashboard.orders.show', $order)
            ->with('status', "Order {$order->reference} created.");
    }

    public function show(Order $order, TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($order->organization_id === $organization->id, 404);
        Gate::authorize('view', $order);

        $order->load(['items.product', 'timelineEvents.actor:id,name', 'store:id,name']);
        $canUpdate = Gate::allows('update', $order);

        $variants = ProductVariant::query()
            ->with(['product:id,name,image_path,track_inventory', 'inventoryItem:id,product_variant_id,physical_qty,reserved_qty'])
            ->where('organization_id', $organization->id)
            ->where('is_active', true)
            ->orderBy('id')
            ->get()
            ->map(static fn (ProductVariant $v): array => [
                'id' => $v->id,
                'product_id' => $v->product_id,
                'product_name' => $v->product->name ?? 'Product',
                'variant_name' => $v->name,
                'label' => ($v->product->name ?? 'Product').($v->is_default ? '' : " — {$v->name}"),
                'sku' => $v->sku,
                'price_minor' => $v->price_minor,
                'currency_code' => $v->currency_code,
                'image_url' => $v->product?->imageUrl(),
                'available_qty' => $v->inventoryItem?->availableQty() ?? 0,
            ])
            ->all();

        $wilayas = Wilaya::query()
            ->where('is_active', true)
            ->orderBy('code')
            ->get(['id', 'code', 'name_fr'])
            ->map(static fn (Wilaya $w): array => [
                'id' => $w->id,
                'code' => $w->code,
                'name_fr' => $w->name_fr,
                'label' => "{$w->code} - {$w->name_fr}",
            ])
            ->all();

        $communes = Commune::query()
            ->orderBy('name_fr')
            ->get(['id', 'wilaya_id', 'name_fr'])
            ->map(static fn (Commune $c): array => [
                'id' => $c->id,
                'wilaya_id' => $c->wilaya_id,
                'name_fr' => $c->name_fr,
            ])
            ->all();

        return Inertia::render('dashboard/orders/show', [
            'order' => [
                'ulid' => $order->ulid,
                'reference' => $order->reference,
                'source' => $order->source->value,
                'store_name' => $order->store?->name,
                'status' => $order->status->value,
                'confirmation_status' => $order->confirmation_status->value,
                'fulfillment_status' => $order->fulfillment_status->value,
                'delivery_status' => $order->delivery_status->value,
                'payment_status' => $order->payment_status->value,
                'customer_name' => $order->customer_name,
                'customer_phone' => $order->customer_phone,
                'secondary_phone' => is_string($order->metadata['secondary_phone'] ?? null)
                    ? $order->metadata['secondary_phone']
                    : null,
                'customer_email' => $order->customer_email,
                'wilaya_id' => $order->wilaya_id,
                'wilaya_name' => $order->wilaya_name,
                'commune_id' => $order->commune_id,
                'commune_name' => $order->commune_name,
                'delivery_type' => is_string($order->metadata['delivery_type'] ?? null)
                    ? $order->metadata['delivery_type']
                    : 'home',
                'desk_name' => is_string($order->metadata['desk_name'] ?? null)
                    ? $order->metadata['desk_name']
                    : null,
                'delivery_address' => $order->delivery_address,
                'subtotal_minor' => $order->subtotal_minor,
                'discount_minor' => $order->discount_minor,
                'delivery_fee_minor' => $order->delivery_fee_minor,
                'total_minor' => $order->total_minor,
                'currency_code' => $order->currency_code,
                'notes' => $order->notes,
                'created_at' => $order->created_at?->toIso8601String(),
                'items' => $order->items->map(static fn (OrderItem $item): array => [
                    'id' => $item->id,
                    'product_id' => $item->product_id,
                    'product_ulid' => $item->product?->ulid,
                    'product_variant_id' => $item->product_variant_id,
                    'product_name' => $item->product_name,
                    'variant_name' => $item->variant_name,
                    'sku' => $item->sku,
                    'image_url' => $item->product?->imageUrl(),
                    'unit_price_minor' => $item->unit_price_minor,
                    'quantity' => $item->quantity,
                    'line_total_minor' => $item->line_total_minor,
                    'currency_code' => $item->currency_code,
                ])->all(),
                'timeline' => $order->timelineEvents->map(static fn (OrderTimelineEvent $event): array => [
                    'id' => $event->id,
                    'event_type' => $event->event_type,
                    'summary' => $event->summary,
                    'actor_name' => $event->actor->name ?? 'System',
                    'created_at' => $event->created_at->toIso8601String(),
                ])->all(),
            ],
            'canUpdate' => $canUpdate,
            'canCancel' => Gate::allows('cancel', $order),
            'canFulfill' => Gate::allows('fulfill', $order),
            'variants' => $variants,
            'wilayas' => $wilayas,
            'communes' => $communes,
        ]);
    }

    public function update(
        Request $request,
        Order $order,
        TenantContext $tenantContext,
        UpdateOrderAction $updateOrder,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($order->organization_id === $organization->id, 404);
        Gate::authorize('update', $order);

        /** @var array{
         *     customer_name: string,
         *     customer_phone: string,
         *     secondary_phone?: string|null,
         *     customer_email?: string|null,
         *     wilaya_id?: int|null,
         *     commune_id?: int|null,
         *     delivery_type?: string|null,
         *     desk_name?: string|null,
         *     delivery_address?: string|null,
         *     delivery_fee_minor?: int,
         *     discount_minor?: int,
         *     notes?: string|null,
         *     items: list<array{product_variant_id: int, quantity: int}>
         * } $validated
         */
        $validated = $request->validate([
            'customer_name' => ['required', 'string', 'min:2', 'max:140'],
            'customer_phone' => ['required', 'string', 'min:8', 'max:32'],
            'secondary_phone' => ['nullable', 'string', 'min:8', 'max:32'],
            'customer_email' => ['nullable', 'email', 'max:255'],
            'wilaya_id' => ['nullable', 'integer', 'exists:wilayas,id'],
            'commune_id' => ['nullable', 'integer', 'exists:communes,id'],
            'delivery_type' => ['nullable', 'string', Rule::in(['home', 'desk'])],
            'desk_name' => ['nullable', 'string', 'max:180'],
            'delivery_address' => ['nullable', 'string', 'max:500'],
            'delivery_fee_minor' => ['nullable', 'integer', 'min:0'],
            'discount_minor' => ['nullable', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_variant_id' => ['required', 'integer'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:1000'],
        ]);

        try {
            $updateOrder->execute($order, $validated, $request->user());
        } catch (InsufficientStockException|InvalidArgumentException $e) {
            return back()->withErrors(['items' => $e->getMessage()]);
        }

        return back()->with('status', "Order {$order->reference} updated.");
    }

    public function updateFulfillment(
        Request $request,
        Order $order,
        TenantContext $tenantContext,
        UpdateFulfillmentStatusAction $updateFulfillment,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($order->organization_id === $organization->id, 404);
        Gate::authorize('fulfill', $order);

        /** @var array{fulfillment_status: string} $validated */
        $validated = $request->validate([
            'fulfillment_status' => [
                'required',
                'string',
                Rule::in([
                    FulfillmentStatus::Preparing->value,
                    FulfillmentStatus::Ready->value,
                    FulfillmentStatus::Fulfilled->value,
                ]),
            ],
        ]);

        try {
            $updateFulfillment->execute(
                order: $order,
                nextStatus: FulfillmentStatus::from($validated['fulfillment_status']),
                actor: $request->user(),
            );
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['fulfillment_status' => $e->getMessage()]);
        }

        return back()->with('status', 'Fulfillment status updated.');
    }

    public function cancel(
        Request $request,
        Order $order,
        TenantContext $tenantContext,
        CancelOrderAction $cancelOrder,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($order->organization_id === $organization->id, 404);
        Gate::authorize('cancel', $order);

        /** @var array{reason?: string|null} $validated */
        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        try {
            $cancelOrder->execute(
                order: $order,
                reason: $validated['reason'] ?? 'Cancelled by merchant',
                actor: $request->user(),
            );
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['reason' => $e->getMessage()]);
        }

        return back()->with('status', 'Order cancelled.');
    }
}
