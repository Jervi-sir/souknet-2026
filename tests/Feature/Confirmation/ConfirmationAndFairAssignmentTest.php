<?php

declare(strict_types=1);

use App\Domains\Agents\Actions\UpdateAgentAvailabilityAction;
use App\Domains\Agents\Enums\AgentAvailability;
use App\Domains\Agents\Models\Agent;
use App\Domains\Confirmation\Actions\AssignPendingConfirmationTasksAction;
use App\Domains\Confirmation\Actions\ExpireStaleAssignmentsAction;
use App\Domains\Confirmation\Actions\RecordConfirmationAttemptAction;
use App\Domains\Confirmation\Enums\CallOutcome;
use App\Domains\Confirmation\Enums\ConfirmationMode;
use App\Domains\Confirmation\Enums\ConfirmationPoolType;
use App\Domains\Confirmation\Models\ConfirmationAssignment;
use App\Domains\Confirmation\Models\ConfirmationAttempt;
use App\Domains\Confirmation\Models\ConfirmationTask;
use App\Domains\Inventory\Models\InventoryItem;
use App\Domains\Orders\Actions\CreateOrderAction;
use App\Domains\Orders\Enums\ConfirmationStatus;
use App\Domains\Orders\Enums\OrderStatus;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Products\Actions\CreateProductAction;
use App\Models\User;
use Illuminate\Database\QueryException;

function seedOrgWithQueuedOrders(string $orgName, int $orderCount, ConfirmationMode $mode = ConfirmationMode::SouknetShared): array
{
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => $orgName]);
    $org->update([
        'settings' => [
            'confirmation' => [
                'mode' => $mode->value,
                'max_attempts' => 2,
                'expiration_minutes' => 60,
            ],
        ],
    ]);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => "{$orgName} Product",
        'price_minor' => 200000,
        'initial_stock' => 50,
    ], $owner);

    $variant = $product->variants->firstOrFail();
    $createOrder = app(CreateOrderAction::class);

    $orders = [];
    for ($i = 1; $i <= $orderCount; $i++) {
        $orders[] = $createOrder->execute($org, [
            'customer_name' => "Customer {$i}",
            'customer_phone' => '0550'.str_pad((string) ($org->id * 100 + $i), 6, '0', STR_PAD_LEFT),
            'items' => [['product_variant_id' => $variant->id, 'quantity' => 1]],
        ], $owner);
    }

    return [$owner, $org, $variant, $orders];
}

test('shared agent pool assigns tasks fairly across organizations via round-robin without starving smaller merchants', function () {
    [, $orgA] = seedOrgWithQueuedOrders('Big Merchant A', 5);
    [, $orgB] = seedOrgWithQueuedOrders('Small Merchant B', 2);
    [, $orgC] = seedOrgWithQueuedOrders('Small Merchant C', 2);

    // 3 shared Souknet agents, each with capacity = 1
    Agent::factory()->platformShared()->count(3)->create(['max_active_assignments' => 1]);

    $assigned = app(AssignPendingConfirmationTasksAction::class)->execute(ConfirmationPoolType::SouknetShared);

    expect($assigned)->toBe(3);

    $assignedOrgIds = ConfirmationAssignment::query()
        ->whereNull('released_at')
        ->pluck('organization_id')
        ->sort()
        ->values()
        ->all();

    // Every organization received exactly 1 assignment on round 1 (Org B and C were NOT starved by Org A)
    expect($assignedOrgIds)->toBe([$orgA->id, $orgB->id, $orgC->id]);
});

test('postgresql partial unique index prevents duplicate active assignments on the same confirmation task', function () {
    [, $org] = seedOrgWithQueuedOrders('Concurrency Org', 1, ConfirmationMode::Merchant);
    $task = ConfirmationTask::query()->where('organization_id', $org->id)->firstOrFail();

    $agent1 = Agent::factory()->create(['organization_id' => $org->id]);
    $agent2 = Agent::factory()->create(['organization_id' => $org->id]);

    ConfirmationAssignment::query()->create([
        'organization_id' => $org->id,
        'confirmation_task_id' => $task->id,
        'agent_id' => $agent1->id,
        'assigned_at' => now()->utc(),
        'expires_at' => now()->utc()->addHour(),
    ]);

    expect(fn () => ConfirmationAssignment::query()->create([
        'organization_id' => $org->id,
        'confirmation_task_id' => $task->id,
        'agent_id' => $agent2->id,
        'assigned_at' => now()->utc(),
        'expires_at' => now()->utc()->addHour(),
    ]))->toThrow(QueryException::class);
});

test('stale assignments expire and requeue with boosted priority, and going offline releases untreated tasks', function () {
    [, $org] = seedOrgWithQueuedOrders('Expiry Org', 2, ConfirmationMode::Merchant);
    $agent = Agent::factory()->create(['organization_id' => $org->id, 'max_active_assignments' => 2]);

    app(AssignPendingConfirmationTasksAction::class)->execute(ConfirmationPoolType::Merchant, $org->id);

    $assignments = ConfirmationAssignment::query()->where('agent_id', $agent->id)->get();
    expect($assignments)->toHaveCount(2);

    // Expire the first assignment
    $firstAssignment = $assignments->firstOrFail();
    $firstAssignment->update(['expires_at' => now()->utc()->subMinutes(5)]);

    $expiredCount = app(ExpireStaleAssignmentsAction::class)->execute();
    expect($expiredCount)->toBe(1);

    $firstTask = ConfirmationTask::query()->findOrFail($firstAssignment->confirmation_task_id);
    expect($firstTask->status)->toBe(ConfirmationStatus::Queued)
        ->and($firstTask->priority)->toBe(10)
        ->and($firstAssignment->fresh()?->release_reason)->toBe('expired');

    // Going offline releases the second untreated assignment while keeping agent is_active = true
    app(UpdateAgentAvailabilityAction::class)->execute($agent, AgentAvailability::Offline);

    expect($agent->fresh()?->is_active)->toBeTrue()
        ->and($agent->fresh()?->availability)->toBe(AgentAvailability::Offline)
        ->and(ConfirmationAssignment::query()->where('agent_id', $agent->id)->whereNull('released_at')->count())->toBe(0);
});

test('immutable call attempts preserve history and drive confirmed, rejected, and exhausted lifecycles', function () {
    [, $org, $variant, $orders] = seedOrgWithQueuedOrders('Outcome Org', 3, ConfirmationMode::Merchant);
    $agentUser = User::factory()->create();
    $agent = Agent::factory()->create([
        'user_id' => $agentUser->id,
        'organization_id' => $org->id,
        'max_active_assignments' => 3,
    ]);

    app(AssignPendingConfirmationTasksAction::class)->execute(ConfirmationPoolType::Merchant, $org->id);

    $recordAttempt = app(RecordConfirmationAttemptAction::class);
    $tasks = ConfirmationTask::query()->where('organization_id', $org->id)->orderBy('id')->get();

    // Task 1: Confirmed → order becomes accepted
    $recordAttempt->execute($tasks[0], $agent, CallOutcome::Confirmed, 'Confirmed address', null, $agentUser);
    expect($tasks[0]->fresh()?->status)->toBe(ConfirmationStatus::Confirmed)
        ->and($orders[0]->fresh()?->status)->toBe(OrderStatus::Accepted);

    // Task 2: Customer Cancelled → order cancelled AND stock reservation released
    $inventoryBefore = InventoryItem::query()->where('product_variant_id', $variant->id)->firstOrFail()->reserved_qty;
    $recordAttempt->execute($tasks[1], $agent, CallOutcome::CustomerCancelled, 'Changed mind', null, $agentUser);
    $inventoryAfter = InventoryItem::query()->where('product_variant_id', $variant->id)->firstOrFail()->reserved_qty;

    expect($tasks[1]->fresh()?->status)->toBe(ConfirmationStatus::Rejected)
        ->and($orders[1]->fresh()?->status)->toBe(OrderStatus::Cancelled)
        ->and($inventoryAfter)->toBe($inventoryBefore - 1);

    // Task 3: No Answer twice (max_attempts = 2) → does NOT cancel order, becomes exhausted, preserves both attempts
    $recordAttempt->execute($tasks[2], $agent, CallOutcome::NoAnswer, 'Attempt 1', null, $agentUser);
    expect($tasks[2]->fresh()?->status)->toBe(ConfirmationStatus::Scheduled)
        ->and($orders[2]->fresh()?->status)->toBe(OrderStatus::Pending);

    // Re-assign task 3 for attempt 2
    $tasks[2]->update(['next_eligible_at' => now()->utc()->subMinute()]);
    app(AssignPendingConfirmationTasksAction::class)->execute(ConfirmationPoolType::Merchant, $org->id);

    $recordAttempt->execute($tasks[2]->fresh(), $agent, CallOutcome::Unreachable, 'Attempt 2', null, $agentUser);
    expect($tasks[2]->fresh()?->status)->toBe(ConfirmationStatus::Exhausted)
        ->and(ConfirmationAttempt::query()->where('confirmation_task_id', $tasks[2]->id)->count())->toBe(2);
});

test('shared agent cannot access or mutate a confirmation task assigned to another agent', function () {
    [, $org] = seedOrgWithQueuedOrders('Isolation Org', 1, ConfirmationMode::SouknetShared);

    $agentUser1 = User::factory()->create();
    $agentUser2 = User::factory()->create();
    Agent::factory()->platformShared()->create(['user_id' => $agentUser1->id, 'max_active_assignments' => 1]);
    Agent::factory()->platformShared()->offline()->create(['user_id' => $agentUser2->id, 'max_active_assignments' => 1]);

    app(AssignPendingConfirmationTasksAction::class)->execute(ConfirmationPoolType::SouknetShared);
    $task = ConfirmationTask::query()->where('organization_id', $org->id)->firstOrFail();

    $this->actingAs($agentUser2)
        ->post(route('agent.confirmation.attempts.store', $task), [
            'outcome' => CallOutcome::Confirmed->value,
        ])
        ->assertForbidden();
});
