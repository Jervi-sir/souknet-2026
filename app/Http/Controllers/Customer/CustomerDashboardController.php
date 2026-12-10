<?php

declare(strict_types=1);

namespace App\Http\Controllers\Customer;

use App\Domains\Customers\Models\Customer;
use App\Domains\Delivery\Models\Shipment;
use App\Domains\Orders\Enums\DeliveryStatus;
use App\Domains\Orders\Enums\OrderStatus;
use App\Domains\Orders\Models\Order;
use App\Domains\Orders\Models\OrderItem;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CustomerDashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $customerIds = [];
        if ($user->normalized_phone !== null && $user->normalized_phone !== '') {
            $customerIds = Customer::query()
                ->where('normalized_phone', $user->normalized_phone)
                ->pluck('id')
                ->all();
        }

        $ordersCollection = Order::query()
            ->with([
                'items',
                'store:id,name,subdomain',
                'organization:id,name',
            ])
            ->where(static function ($query) use ($customerIds, $user): void {
                if ($customerIds !== []) {
                    $query->whereIn('customer_id', $customerIds);
                    if ($user->email !== '') {
                        $query->orWhere('customer_email', $user->email);
                    }
                } else {
                    $query->where('customer_email', $user->email);
                }
            })
            ->orderByDesc('id')
            ->limit(100)
            ->get();

        $shipmentsByOrderId = $ordersCollection->isNotEmpty()
            ? Shipment::query()
                ->whereIn('order_id', $ordersCollection->pluck('id'))
                ->orderByDesc('id')
                ->get(['id', 'order_id', 'tracking_number'])
                ->keyBy('order_id')
            : collect();

        $orders = $ordersCollection->map(static function (Order $order) use ($shipmentsByOrderId): array {
            $shipment = $shipmentsByOrderId->get($order->id);
            $trackUrl = $order->store?->subdomain !== null
                ? route('storefront.orders.track', [
                    'subdomain' => $order->store->subdomain,
                    'order' => $order->ulid,
                ])
                : route('public.orders.track', $order->ulid);

            return [
                'ulid' => $order->ulid,
                'reference' => $order->reference,
                'source' => $order->source->value,
                'organization_name' => $order->organization->name ?? '',
                'store_name' => $order->store?->name,
                'store_subdomain' => $order->store?->subdomain,
                'status' => $order->status->value,
                'confirmation_status' => $order->confirmation_status->value,
                'fulfillment_status' => $order->fulfillment_status->value,
                'delivery_status' => $order->delivery_status->value,
                'tracking_number' => $shipment?->tracking_number,
                'wilaya_name' => $order->wilaya_name,
                'commune_name' => $order->commune_name,
                'total_minor' => $order->total_minor,
                'currency_code' => $order->currency_code,
                'created_at' => $order->created_at?->toIso8601String(),
                'track_url' => $trackUrl,
                'items' => $order->items->map(static fn (OrderItem $item): array => [
                    'id' => $item->id,
                    'product_name' => $item->product_name,
                    'variant_name' => $item->variant_name,
                    'quantity' => $item->quantity,
                    'line_total_minor' => $item->line_total_minor,
                    'currency_code' => $item->currency_code,
                ])->all(),
            ];
        })->all();

        $inProgressCount = $ordersCollection
            ->filter(static fn (Order $o): bool => ! $o->status->isTerminal() && $o->delivery_status !== DeliveryStatus::Delivered)
            ->count();

        $deliveredCount = $ordersCollection
            ->filter(static fn (Order $o): bool => $o->delivery_status === DeliveryStatus::Delivered)
            ->count();

        $totalSpentMinor = $ordersCollection
            ->filter(static fn (Order $o): bool => $o->status !== OrderStatus::Cancelled)
            ->sum('total_minor');

        return Inertia::render('customer/dashboard', [
            'customer' => [
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'normalized_phone' => $user->normalized_phone,
            ],
            'stats' => [
                'total_orders' => count($orders),
                'in_progress_orders' => $inProgressCount,
                'delivered_orders' => $deliveredCount,
                'total_spent_minor' => $totalSpentMinor,
            ],
            'orders' => $orders,
        ]);
    }

    public function updateProfile(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);

        /** @var array{name: string, phone: string} $validated */
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'min:8', 'max:32'],
        ]);

        $user->update([
            'name' => trim($validated['name']),
            'phone' => trim($validated['phone']),
        ]);

        return back()->with('status', 'Customer contact phone updated.');
    }
}
