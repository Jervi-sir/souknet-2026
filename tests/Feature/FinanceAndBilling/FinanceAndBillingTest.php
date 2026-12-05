<?php

declare(strict_types=1);

use App\Domains\Authorization\Models\AuditLog;
use App\Domains\Authorization\Support\EntitlementChecker;
use App\Domains\Billing\Actions\MarkInvoicePaidAction;
use App\Domains\Billing\Actions\ProcessExpiredSubscriptionsAction;
use App\Domains\Billing\Actions\SubscribeOrganizationAction;
use App\Domains\Billing\Enums\BillingCycle;
use App\Domains\Billing\Enums\InvoiceStatus;
use App\Domains\Billing\Enums\SubscriptionStatus;
use App\Domains\Billing\Models\Invoice;
use App\Domains\Billing\Models\Plan;
use App\Domains\Delivery\Actions\CreateShipmentAction;
use App\Domains\Delivery\Actions\SyncDeliveryAccountAction;
use App\Domains\Delivery\Enums\CodSettlementStatus;
use App\Domains\Delivery\Enums\DeliveryMethod;
use App\Domains\Delivery\Models\DeliveryAccount;
use App\Domains\Delivery\Models\DeliveryCompany;
use App\Domains\Finance\Actions\ReconcileCarrierRemittanceAction;
use App\Domains\Finance\Enums\CodLedgerEntryType;
use App\Domains\Finance\Enums\RemittanceStatus;
use App\Domains\Finance\Models\CodLedgerEntry;
use App\Domains\Orders\Actions\CreateOrderAction;
use App\Domains\Orders\Enums\PaymentStatus;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Products\Actions\CreateProductAction;
use App\Models\User;
use Database\Seeders\BillingPlanSeeder;
use Database\Seeders\DeliveryCompanySeeder;
use Illuminate\Support\Facades\Http;

test('cod delivery records cod_held ledger entry and remittance reconciliation detects exact match vs discrepancy', function () {
    $this->seed(DeliveryCompanySeeder::class);

    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Cod Finance Org']);
    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Jacket',
        'price_minor' => 400000, // 4,000 DZD
        'initial_stock' => 10,
    ], $owner);
    $variant = $product->variants->firstOrFail();

    $order1 = app(CreateOrderAction::class)->execute($org, [
        'customer_name' => 'Client 1',
        'customer_phone' => '0550111111',
        'items' => [['product_variant_id' => $variant->id, 'quantity' => 1]],
    ], $owner);

    $order2 = app(CreateOrderAction::class)->execute($org, [
        'customer_name' => 'Client 2',
        'customer_phone' => '0550222222',
        'items' => [['product_variant_id' => $variant->id, 'quantity' => 1]],
    ], $owner);

    $yalidine = DeliveryCompany::query()->where('code', 'yalidine')->firstOrFail();
    $account = DeliveryAccount::query()->create([
        'organization_id' => $org->id,
        'delivery_company_id' => $yalidine->id,
        'label' => 'Yalidine Finance',
        'credentials' => ['api_id' => 'id', 'api_token' => 'tok'],
        'is_active' => true,
        'credentials_valid' => true,
    ]);

    Http::fake([
        'https://api.yalidine.app/v1/parcels' => Http::sequence()
            ->push([['import_id' => 'I1', 'tracking' => 'TRK-1', 'last_status' => 'En préparation']], 200)
            ->push([['import_id' => 'I2', 'tracking' => 'TRK-2', 'last_status' => 'En préparation']], 200),
        'https://api.yalidine.app/v1/histories*' => Http::response([
            'data' => [
                ['id' => 'e1', 'tracking' => 'TRK-1', 'status' => 'Livré', 'date_status' => '2026-12-05 12:00:00'],
                ['id' => 'e2', 'tracking' => 'TRK-2', 'status' => 'Livré', 'date_status' => '2026-12-05 12:05:00'],
            ],
        ], 200),
    ]);

    $createShipment = app(CreateShipmentAction::class);
    $s1 = $createShipment->execute($order1, $account, DeliveryMethod::Home, null, $owner);
    $s2 = $createShipment->execute($order2, $account, DeliveryMethod::Home, null, $owner);

    app(SyncDeliveryAccountAction::class)->execute($account);

    // Delivered shipments automatically recorded `cod_held` ledger entries
    expect(CodLedgerEntry::query()->where('organization_id', $org->id)->where('entry_type', CodLedgerEntryType::CodHeld)->count())->toBe(2);

    $reconcile = app(ReconcileCarrierRemittanceAction::class);

    // Exact reconciliation for shipment 1: 4,000 DZD gross - 500 DZD carrier fee = 3,500 DZD net
    $rem1 = $reconcile->execute($org, $account, [$s1->id], carrierFeesMinor: 50000, receivedMinor: 350000, reference: 'REM-001', actor: $owner);
    expect($rem1->status)->toBe(RemittanceStatus::Reconciled)
        ->and($rem1->discrepancy_minor)->toBe(0)
        ->and($s1->fresh()?->cod_settlement_status)->toBe(CodSettlementStatus::Reconciled)
        ->and($order1->fresh()?->payment_status)->toBe(PaymentStatus::Paid);

    // Short payment on shipment 2: expected net 3,500 DZD, received 3,000 DZD → Disputed (-500 DZD)
    $rem2 = $reconcile->execute($org, $account, [$s2->id], carrierFeesMinor: 50000, receivedMinor: 300000, reference: 'REM-002', actor: $owner);
    expect($rem2->status)->toBe(RemittanceStatus::Disputed)
        ->and($rem2->discrepancy_minor)->toBe(-50000)
        ->and($s2->fresh()?->cod_settlement_status)->toBe(CodSettlementStatus::Disputed)
        ->and(AuditLog::query()->where('action', 'finance.remittance_reconciled')->count())->toBe(2);
});

test('billing plans drive EntitlementChecker, invoices settle idempotently, and expiration preserves business data', function () {
    $this->seed(BillingPlanSeeder::class);

    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'SaaS Merchant']);

    $starter = Plan::query()->where('code', 'starter')->firstOrFail();
    $growth = Plan::query()->where('code', 'growth')->firstOrFail();

    $subscribe = app(SubscribeOrganizationAction::class);
    $entitlements = app(EntitlementChecker::class);

    // Starter plan disables souknet_confirmation
    $subscribe->execute($org, $starter, BillingCycle::Monthly, $owner);
    expect($entitlements->hasFeature($org, 'stores'))->toBeTrue()
        ->and($entitlements->hasFeature($org, 'souknet_confirmation'))->toBeFalse();

    // Upgrading to Growth enables souknet_confirmation and generates an open invoice
    $sub = $subscribe->execute($org, $growth, BillingCycle::Monthly, $owner);
    $invoice = Invoice::query()->where('subscription_id', $sub->id)->firstOrFail();

    expect($entitlements->hasFeature($org, 'souknet_confirmation'))->toBeTrue()
        ->and($invoice->status)->toBe(InvoiceStatus::Open)
        ->and($invoice->amount_minor)->toBe(490000);

    // Idempotent invoice payment (BR-28)
    $markPaid = app(MarkInvoicePaidAction::class);
    $paid1 = $markPaid->execute($invoice, 'PAY-REF-777');
    $paid2 = $markPaid->execute($invoice, 'PAY-REF-777');
    expect($paid1->status)->toBe(InvoiceStatus::Paid)
        ->and($paid2->external_payment_reference)->toBe('PAY-REF-777');

    // Expiring subscription moves through grace_period -> expired without destroying org data (BR-06)
    $sub->update(['current_period_ends_at' => now()->utc()->subDay()]);
    app(ProcessExpiredSubscriptionsAction::class)->execute();
    expect($sub->fresh()?->status)->toBe(SubscriptionStatus::GracePeriod)
        ->and($entitlements->hasFeature($org, 'souknet_confirmation'))->toBeTrue();

    $sub->update(['grace_ends_at' => now()->utc()->subHour()]);
    app(ProcessExpiredSubscriptionsAction::class)->execute();
    expect($sub->fresh()?->status)->toBe(SubscriptionStatus::Expired)
        ->and($entitlements->hasFeature($org, 'souknet_confirmation'))->toBeFalse()
        ->and($org->fresh())->not->toBeNull();
});
