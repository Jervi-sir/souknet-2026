<?php

declare(strict_types=1);

use App\Domains\Agents\Models\Agent;
use App\Domains\Confirmation\Enums\ConfirmationPoolType;
use App\Domains\Delivery\Actions\CreateShipmentAction;
use App\Domains\Delivery\Actions\SyncDeliveryAccountAction;
use App\Domains\Delivery\Enums\CodSettlementStatus;
use App\Domains\Delivery\Enums\DeliveryMethod;
use App\Domains\Delivery\Enums\ShipmentStatus;
use App\Domains\Delivery\Models\DeliveryAccount;
use App\Domains\Delivery\Models\DeliveryCompany;
use App\Domains\Delivery\Models\ShipmentTrackingEvent;
use App\Domains\FollowUp\Actions\AssignPendingFollowUpCasesAction;
use App\Domains\FollowUp\Actions\RecordFollowUpAttemptAction;
use App\Domains\FollowUp\Enums\FollowUpCaseStatus;
use App\Domains\FollowUp\Enums\FollowUpMode;
use App\Domains\FollowUp\Enums\FollowUpOutcome;
use App\Domains\FollowUp\Enums\FollowUpTarget;
use App\Domains\FollowUp\Models\FollowUpCase;
use App\Domains\Orders\Actions\CreateOrderAction;
use App\Domains\Orders\Enums\OrderStatus;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Products\Actions\CreateProductAction;
use App\Models\User;
use Database\Seeders\DeliveryCompanySeeder;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

function setupDeliveryScenario(): array
{
    test()->seed(DeliveryCompanySeeder::class);

    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Alger Express Shop']);
    $org->update([
        'settings' => [
            'followup' => ['mode' => FollowUpMode::Merchant->value],
        ],
    ]);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Running Shoes',
        'price_minor' => 500000,
        'initial_stock' => 20,
    ], $owner);

    $variant = $product->variants->firstOrFail();

    $order = app(CreateOrderAction::class)->execute($org, [
        'customer_name' => 'Sofiane',
        'customer_phone' => '0550112233',
        'delivery_fee_minor' => 50000,
        'items' => [['product_variant_id' => $variant->id, 'quantity' => 1]],
    ], $owner);

    $yalidine = DeliveryCompany::query()->where('code', 'yalidine')->firstOrFail();

    $account = DeliveryAccount::query()->create([
        'organization_id' => $org->id,
        'delivery_company_id' => $yalidine->id,
        'label' => 'Yalidine Main',
        'credentials' => ['api_id' => 'secret-id', 'api_token' => 'secret-token-xyz'],
        'is_active' => true,
        'credentials_valid' => true,
        'sync_interval_minutes' => 15,
    ]);

    return [$owner, $org, $order, $account];
}

test('delivery account encrypts credentials at rest and hides them from serialization', function () {
    [, , , $account] = setupDeliveryScenario();

    $rawDbValue = DB::table('delivery_accounts')->where('id', $account->id)->value('credentials');

    expect($rawDbValue)->not->toContain('secret-token-xyz')
        ->and($account->toArray())->not->toHaveKey('credentials')
        ->and($account->credentials['api_token'])->toBe('secret-token-xyz');
});

test('shipment creation is idempotent and reconciles timeouts without blind duplicate submission', function () {
    [$owner, , $order, $account] = setupDeliveryScenario();

    Http::fake([
        'https://api.yalidine.app/v1/parcels*' => Http::sequence()
            ->pushResponse(Http::response([
                [
                    'import_id' => 'IMP-1',
                    'tracking' => 'YAL-TRACK-001',
                    'last_status' => 'En préparation',
                ],
            ], 200)),
    ]);

    $createShipment = app(CreateShipmentAction::class);

    $first = $createShipment->execute($order, $account, DeliveryMethod::Home, null, $owner);
    $second = $createShipment->execute($order, $account, DeliveryMethod::Home, null, $owner);

    expect($first->tracking_number)->toBe('YAL-TRACK-001')
        ->and($first->status)->toBe(ShipmentStatus::Submitted)
        ->and($second->id)->toBe($first->id);

    Http::assertSentCount(1);
});

test('shipment creation reconciles ambiguous timeouts by reference without blind duplicate submission', function () {
    [$owner, , $order, $account] = setupDeliveryScenario();

    Http::fake([
        'https://api.yalidine.app/v1/parcels' => static function () {
            throw new ConnectionException('Read timed out');
        },
        'https://api.yalidine.app/v1/parcels?*' => Http::response([
            'data' => [[
                'import_id' => 'IMP-2',
                'tracking' => 'YAL-RECONCILED-002',
                'last_status' => 'En préparation',
            ]],
        ], 200),
    ]);

    $reconciled = app(CreateShipmentAction::class)->execute($order, $account, DeliveryMethod::Home, 'order:reconcile-key', $owner);

    expect($reconciled->status)->toBe(ShipmentStatus::Submitted)
        ->and($reconciled->tracking_number)->toBe('YAL-RECONCILED-002');
});

test('tracking sync deduplicates events, never fabricates timestamps, prevents out-of-order regression, and sets cod held_by_carrier on delivered', function () {
    [$owner, , $order, $account] = setupDeliveryScenario();

    Http::fake([
        'https://api.yalidine.app/v1/parcels' => Http::response([
            ['import_id' => 'IMP-10', 'tracking' => 'YAL-900', 'last_status' => 'En préparation'],
        ], 200),
        'https://api.yalidine.app/v1/histories*' => Http::sequence()
            ->push([
                'data' => [
                    ['id' => 'ev-1', 'tracking' => 'YAL-900', 'status' => 'Livré', 'center_name' => 'Alger', 'date_status' => ''],
                    ['id' => 'ev-1', 'tracking' => 'YAL-900', 'status' => 'Livré', 'center_name' => 'Alger', 'date_status' => ''], // Duplicate
                    ['id' => 'ev-2', 'tracking' => 'YAL-900', 'status' => 'En transit', 'center_name' => 'Blida', 'date_status' => '2026-12-05 10:00:00'], // Out-of-order lower rank
                ],
            ], 200),
    ]);

    $shipment = app(CreateShipmentAction::class)->execute($order, $account, DeliveryMethod::Home, null, $owner);
    $log = app(SyncDeliveryAccountAction::class)->execute($account);

    $shipment->refresh();
    $order->refresh();

    expect($log->status)->toBe('success')
        ->and($log->events_ingested)->toBe(2) // Duplicate ignored
        ->and($shipment->status)->toBe(ShipmentStatus::Delivered) // Out-of-order InTransit did NOT regress Delivered
        ->and($shipment->cod_settlement_status)->toBe(CodSettlementStatus::HeldByCarrier) // BR-27
        ->and($order->status)->toBe(OrderStatus::Completed);

    // Missing provider timestamp must remain null (never fabricated)
    $deliveredEvent = ShipmentTrackingEvent::query()
        ->where('shipment_id', $shipment->id)
        ->where('provider_event_id', 'ev-1')
        ->firstOrFail();

    expect($deliveredEvent->provider_occurred_at)->toBeNull();
});

test('sync isolates auth failures and rate limits per delivery account', function () {
    [$owner, , $order, $account] = setupDeliveryScenario();

    Http::fake([
        'https://api.yalidine.app/v1/parcels' => Http::response([
            ['import_id' => 'IMP-11', 'tracking' => 'YAL-901', 'last_status' => 'En préparation'],
        ], 200),
        'https://api.yalidine.app/v1/histories*' => Http::sequence()
            ->push([], 429, ['Retry-After' => '600'])
            ->push([], 401),
    ]);

    app(CreateShipmentAction::class)->execute($order, $account, DeliveryMethod::Home, null, $owner);

    $rateLimitLog = app(SyncDeliveryAccountAction::class)->execute($account);
    expect($rateLimitLog->status)->toBe('rate_limited')
        ->and($account->fresh()?->consecutive_failures)->toBe(1)
        ->and($account->fresh()?->credentials_valid)->toBeTrue();

    $authFailLog = app(SyncDeliveryAccountAction::class)->execute($account->fresh());
    expect($authFailLog->status)->toBe('auth_failed')
        ->and($account->fresh()?->credentials_valid)->toBeFalse();
});

test('delivery failure auto-opens one followup case, enforces agent isolation, and resolving case never mutates shipment status', function () {
    [$owner, $org, $order, $account] = setupDeliveryScenario();

    Http::fake([
        'https://api.yalidine.app/v1/parcels' => Http::response([
            ['import_id' => 'IMP-20', 'tracking' => 'YAL-FAIL-1', 'last_status' => 'En préparation'],
        ], 200),
        'https://api.yalidine.app/v1/histories*' => Http::response([
            'data' => [
                ['id' => 'ev-fail-1', 'tracking' => 'YAL-FAIL-1', 'status' => 'Échec livraison - client injoignable', 'center_name' => 'Oran', 'date_status' => '2026-12-05 14:00:00'],
                ['id' => 'ev-fail-2', 'tracking' => 'YAL-FAIL-1', 'status' => 'Échec livraison - 2ème tentative', 'center_name' => 'Oran', 'date_status' => '2026-12-05 16:00:00'],
            ],
        ], 200),
    ]);

    $shipment = app(CreateShipmentAction::class)->execute($order, $account, DeliveryMethod::Home, null, $owner);
    app(SyncDeliveryAccountAction::class)->execute($account);

    // Exactly 1 active follow-up case opened (duplicate active cases prevented)
    $cases = FollowUpCase::query()->where('order_id', $order->id)->get();
    expect($cases)->toHaveCount(1);
    $case = $cases->firstOrFail();

    $agentUser1 = User::factory()->create();
    $agentUser2 = User::factory()->create();
    $agent1 = Agent::factory()->create([
        'user_id' => $agentUser1->id,
        'organization_id' => $org->id,
        'departments' => ['followup'],
    ]);
    Agent::factory()->offline()->create([
        'user_id' => $agentUser2->id,
        'organization_id' => $org->id,
        'departments' => ['followup'],
    ]);

    $assigned = app(AssignPendingFollowUpCasesAction::class)->execute(ConfirmationPoolType::Merchant, $org->id);
    expect($assigned)->toBe(1);

    // Agent 2 cannot mutate Agent 1's assigned case (403)
    $this->actingAs($agentUser2)
        ->post(route('agent.followup.attempts.store', $case), [
            'target' => FollowUpTarget::Customer->value,
            'outcome' => FollowUpOutcome::RedeliveryScheduled->value,
        ])
        ->assertForbidden();

    // Agent 1 resolves the follow-up case → Shipment status MUST remain delivery_failed (BR-22)
    app(RecordFollowUpAttemptAction::class)->execute(
        followUpCase: $case,
        agent: $agent1,
        target: FollowUpTarget::Customer,
        outcome: FollowUpOutcome::RedeliveryScheduled,
        notes: 'Customer confirmed tomorrow 10am',
        actor: $agentUser1,
    );

    expect($case->fresh()?->status)->toBe(FollowUpCaseStatus::Resolved)
        ->and($shipment->fresh()?->status)->toBe(ShipmentStatus::DeliveryFailed);
});
