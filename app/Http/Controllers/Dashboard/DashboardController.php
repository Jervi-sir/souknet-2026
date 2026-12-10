<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Finance\Enums\CodLedgerEntryType;
use App\Domains\Finance\Models\CodLedgerEntry;
use App\Domains\FollowUp\Enums\FollowUpCaseStatus;
use App\Domains\FollowUp\Models\FollowUpCase;
use App\Domains\Orders\Enums\ConfirmationStatus;
use App\Domains\Orders\Enums\DeliveryStatus;
use App\Domains\Orders\Enums\OrderStatus;
use App\Domains\Orders\Models\Order;
use App\Domains\Products\Enums\ProductStatus;
use App\Domains\Products\Models\Product;
use App\Domains\Stores\Models\LandingPage;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Live tenant-scoped merchant analytics dashboard (zero fabricated numbers).
 */
class DashboardController extends Controller
{
    public function index(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organization();
        if ($organization === null) {
            return Inertia::render('dashboard', ['analytics' => null]);
        }

        $orgId = $organization->id;
        $storeId = $tenantContext->storeId();

        $ordersBase = static fn () => Order::query()
            ->where('organization_id', $orgId)
            ->when($storeId !== null, static fn ($q) => $q->where('store_id', $storeId));

        $totalOrders = $ordersBase()->count();
        $pendingConfirmation = $ordersBase()
            ->whereIn('confirmation_status', [ConfirmationStatus::Pending, ConfirmationStatus::Queued, ConfirmationStatus::Assigned, ConfirmationStatus::Scheduled])
            ->count();
        $confirmedOrders = $ordersBase()
            ->where('confirmation_status', ConfirmationStatus::Confirmed)
            ->count();
        $deliveredOrders = $ordersBase()
            ->where('delivery_status', DeliveryStatus::Delivered)
            ->count();
        $returnedOrCancelled = $ordersBase()
            ->where(static function ($q): void {
                $q->where('status', OrderStatus::Cancelled)
                    ->orWhere('delivery_status', DeliveryStatus::Returned);
            })
            ->count();

        $grossCodMinor = (int) $ordersBase()
            ->where('status', '!=', OrderStatus::Cancelled)
            ->sum('total_minor');

        $storeOrderIds = $storeId !== null
            ? Order::query()->where('organization_id', $orgId)->where('store_id', $storeId)->select('id')
            : null;

        $codHeldMinor = (int) CodLedgerEntry::query()
            ->where('organization_id', $orgId)
            ->where('entry_type', CodLedgerEntryType::CodHeld)
            ->when($storeOrderIds !== null, static fn ($q) => $q->whereIn('order_id', $storeOrderIds))
            ->sum('amount_minor');

        $codReconciledMinor = (int) CodLedgerEntry::query()
            ->where('organization_id', $orgId)
            ->where('entry_type', CodLedgerEntryType::CodRemitted)
            ->when($storeOrderIds !== null, static fn ($q) => $q->whereIn('order_id', $storeOrderIds))
            ->sum('amount_minor');

        $channels = $ordersBase()
            ->select([
                'source',
                DB::raw('COUNT(*) as order_count'),
                DB::raw('COALESCE(SUM(total_minor), 0) as revenue_minor'),
            ])
            ->groupBy('source')
            ->orderByDesc('order_count')
            ->get()
            ->map(static fn (Order $row): array => [
                'source' => $row->source->value,
                'count' => (int) $row->getAttribute('order_count'),
                'revenue_minor' => (int) $row->getAttribute('revenue_minor'),
            ])
            ->all();

        $topWilayas = $ordersBase()
            ->whereNotNull('wilaya_name')
            ->select([
                'wilaya_name',
                DB::raw('COUNT(*) as order_count'),
                DB::raw('COALESCE(SUM(total_minor), 0) as revenue_minor'),
            ])
            ->groupBy('wilaya_name')
            ->orderByDesc('order_count')
            ->limit(5)
            ->get()
            ->map(static fn (Order $row): array => [
                'name' => (string) $row->wilaya_name,
                'count' => (int) $row->getAttribute('order_count'),
                'revenue_minor' => (int) $row->getAttribute('revenue_minor'),
            ])
            ->all();

        $recentOrders = $ordersBase()
            ->latest('id')
            ->limit(6)
            ->get()
            ->map(static fn (Order $order): array => [
                'ulid' => $order->ulid,
                'reference' => $order->reference,
                'customer_name' => $order->customer_name,
                'source' => $order->source->value,
                'status' => $order->status->value,
                'confirmation_status' => $order->confirmation_status->value,
                'delivery_status' => $order->delivery_status->value,
                'total_minor' => $order->total_minor,
                'currency_code' => $order->currency_code,
                'created_at' => $order->created_at?->diffForHumans(),
            ])
            ->all();

        $openFollowUpCount = FollowUpCase::query()
            ->where('organization_id', $orgId)
            ->whereIn('status', [FollowUpCaseStatus::Open, FollowUpCaseStatus::Assigned, FollowUpCaseStatus::InProgress, FollowUpCaseStatus::Scheduled])
            ->when($storeId !== null, static fn ($q) => $q->whereHas('order', static fn ($oq) => $oq->where('store_id', $storeId)))
            ->count();

        $activeProductsCount = Product::query()
            ->where('organization_id', $orgId)
            ->where('status', ProductStatus::Active)
            ->count();

        $publishedLandingPagesCount = LandingPage::query()
            ->where('organization_id', $orgId)
            ->where('is_published', true)
            ->when($storeId !== null, static fn ($q) => $q->where('store_id', $storeId))
            ->count();

        return Inertia::render('dashboard', [
            'analytics' => [
                'orders' => [
                    'total' => $totalOrders,
                    'pending_confirmation' => $pendingConfirmation,
                    'confirmed' => $confirmedOrders,
                    'delivered' => $deliveredOrders,
                    'returned_or_cancelled' => $returnedOrCancelled,
                    'confirmation_rate' => $totalOrders > 0 ? (int) round(($confirmedOrders / $totalOrders) * 100) : 0,
                    'delivery_rate' => $confirmedOrders > 0 ? (int) round(($deliveredOrders / $confirmedOrders) * 100) : 0,
                ],
                'finance' => [
                    'gross_cod_minor' => $grossCodMinor,
                    'cod_held_minor' => $codHeldMinor,
                    'cod_reconciled_minor' => $codReconciledMinor,
                    'currency_code' => $organization->default_currency_code,
                ],
                'operations' => [
                    'open_followup_count' => $openFollowUpCount,
                    'active_products_count' => $activeProductsCount,
                    'published_landing_pages_count' => $publishedLandingPagesCount,
                ],
                'channels' => $channels,
                'top_wilayas' => $topWilayas,
                'recent_orders' => $recentOrders,
            ],
        ]);
    }
}
