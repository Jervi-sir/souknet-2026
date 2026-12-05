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

        $totalOrders = Order::query()->where('organization_id', $orgId)->count();
        $pendingConfirmation = Order::query()
            ->where('organization_id', $orgId)
            ->whereIn('confirmation_status', [ConfirmationStatus::Pending, ConfirmationStatus::Queued, ConfirmationStatus::Assigned, ConfirmationStatus::Scheduled])
            ->count();
        $confirmedOrders = Order::query()
            ->where('organization_id', $orgId)
            ->where('confirmation_status', ConfirmationStatus::Confirmed)
            ->count();
        $deliveredOrders = Order::query()
            ->where('organization_id', $orgId)
            ->where('delivery_status', DeliveryStatus::Delivered)
            ->count();
        $returnedOrCancelled = Order::query()
            ->where('organization_id', $orgId)
            ->where(static function ($q): void {
                $q->where('status', OrderStatus::Cancelled)
                    ->orWhere('delivery_status', DeliveryStatus::Returned);
            })
            ->count();

        $grossCodMinor = (int) Order::query()
            ->where('organization_id', $orgId)
            ->where('status', '!=', OrderStatus::Cancelled)
            ->sum('total_minor');

        $codHeldMinor = (int) CodLedgerEntry::query()
            ->where('organization_id', $orgId)
            ->where('entry_type', CodLedgerEntryType::CodHeld)
            ->sum('amount_minor');

        $codReconciledMinor = (int) CodLedgerEntry::query()
            ->where('organization_id', $orgId)
            ->where('entry_type', CodLedgerEntryType::CodRemitted)
            ->sum('amount_minor');

        $channels = Order::query()
            ->where('organization_id', $orgId)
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

        $topWilayas = Order::query()
            ->where('organization_id', $orgId)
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

        $recentOrders = Order::query()
            ->where('organization_id', $orgId)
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
            ->count();

        $activeProductsCount = Product::query()
            ->where('organization_id', $orgId)
            ->where('status', ProductStatus::Active)
            ->count();

        $publishedLandingPagesCount = LandingPage::query()
            ->where('organization_id', $orgId)
            ->where('is_published', true)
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
