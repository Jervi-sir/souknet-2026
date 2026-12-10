<?php

declare(strict_types=1);

use App\Domains\Agents\Enums\AgentAvailability;
use App\Domains\Agents\Enums\AgentScope;
use App\Domains\Agents\Enums\OperationalDepartment;
use App\Domains\Agents\Models\Agent;
use App\Domains\Confirmation\Actions\RecordConfirmationAttemptAction;
use App\Domains\Confirmation\Enums\CallOutcome;
use App\Domains\Confirmation\Models\ConfirmationTask;
use App\Domains\Orders\Actions\CreateOrderAction;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Enums\OrganizationRole;
use App\Domains\Organizations\Models\OrganizationMembership;
use App\Domains\Products\Actions\CreateProductAction;
use App\Models\User;
use Illuminate\Support\Str;

it('blocks guests, non-agents, followup-only agents, and inactive agents from the confirmation workspace', function (): void {
    $this->get('/agent/confirmation')->assertRedirect('/login');

    $regularUser = User::factory()->create();
    $this->actingAs($regularUser)
        ->get('/agent/confirmation')
        ->assertForbidden();

    $this->actingAs($regularUser)
        ->patch('/agent/availability', ['availability' => AgentAvailability::Available->value])
        ->assertForbidden();

    // Organization owner without a confirmation Agent profile is also blocked
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'No Agent Org']);

    $this->actingAs($owner)
        ->get('/agent/confirmation')
        ->assertForbidden();

    // Follow-up-only agent (suivi) cannot access confirmation workspace
    $followupUser = User::factory()->create();
    Agent::query()->create([
        'ulid' => (string) Str::ulid(),
        'user_id' => $followupUser->id,
        'organization_id' => $org->id,
        'scope' => AgentScope::Organization,
        'departments' => [OperationalDepartment::Followup->value],
        'availability' => AgentAvailability::Available,
        'max_active_assignments' => 5,
        'is_active' => true,
    ]);

    $this->actingAs($followupUser)
        ->get('/agent/confirmation')
        ->assertForbidden();

    // Inactive confirmation agent is also blocked
    $inactiveUser = User::factory()->create();
    Agent::query()->create([
        'ulid' => (string) Str::ulid(),
        'user_id' => $inactiveUser->id,
        'organization_id' => $org->id,
        'scope' => AgentScope::Organization,
        'departments' => [OperationalDepartment::Confirmation->value],
        'availability' => AgentAvailability::Available,
        'max_active_assignments' => 5,
        'is_active' => false,
    ]);

    $this->actingAs($inactiveUser)
        ->get('/agent/confirmation')
        ->assertForbidden();
});

it('allows active confirmation agents to access workspace and redirects dedicated confirmateurs on login', function (): void {
    $owner = User::factory()->create(['password' => 'password']);
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Confirm Org']);

    $confirmateur = User::factory()->create(['password' => 'password']);
    OrganizationMembership::query()->create([
        'organization_id' => $org->id,
        'user_id' => $confirmateur->id,
        'role' => OrganizationRole::ConfirmationAgent,
        'status' => MembershipStatus::Active,
        'joined_at' => now()->utc(),
    ]);

    Agent::query()->create([
        'ulid' => (string) Str::ulid(),
        'user_id' => $confirmateur->id,
        'organization_id' => $org->id,
        'scope' => AgentScope::Organization,
        'departments' => [OperationalDepartment::Confirmation->value],
        'availability' => AgentAvailability::Offline,
        'max_active_assignments' => 5,
        'is_active' => true,
    ]);

    $this->actingAs($confirmateur)
        ->get('/agent/confirmation')
        ->assertOk();

    $this->actingAs($confirmateur)
        ->patch('/agent/availability', ['availability' => AgentAvailability::Available->value])
        ->assertRedirect();

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Unconfirmed Jacket',
        'price_minor' => 250000,
        'initial_stock' => 10,
    ]);
    $variant = $product->variants()->firstOrFail();

    app(CreateOrderAction::class)->execute($org, [
        'customer_name' => 'Test Client',
        'customer_phone' => '0550112233',
        'requires_confirmation' => true,
        'items' => [
            ['product_variant_id' => $variant->id, 'quantity' => 1],
        ],
    ], $owner);

    $this->actingAs($confirmateur)
        ->post('/agent/confirmation/demo-assign')
        ->assertRedirect();

    $agent = $confirmateur->agentProfiles()->firstOrFail();
    expect($agent->confirmationAssignments()->count())->toBe(1);

    $task = ConfirmationTask::query()->firstOrFail();
    app(RecordConfirmationAttemptAction::class)->execute(
        task: $task,
        agent: $agent,
        outcome: CallOutcome::Confirmed,
        notes: 'Confirmed by phone',
        actor: $confirmateur,
    );

    $this->actingAs($confirmateur)
        ->get('/agent/confirmation/confirmed')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('agent/confirmation/confirmed')
            ->has('orders', 1)
        );

    $this->actingAs($owner)
        ->get('/agent/confirmation/confirmed')
        ->assertForbidden();

    auth()->logout();
    session()->flush();

    $this->post('/login', [
        'email' => $confirmateur->email,
        'password' => 'password',
    ])->assertRedirect(route('agent.confirmation.workspace'));

    auth()->logout();
    session()->flush();

    $this->post('/login', [
        'email' => $owner->email,
        'password' => 'password',
    ])->assertRedirect('/dashboard');
});
