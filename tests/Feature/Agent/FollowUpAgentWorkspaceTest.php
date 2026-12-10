<?php

declare(strict_types=1);

use App\Domains\Agents\Enums\AgentAvailability;
use App\Domains\Agents\Enums\AgentScope;
use App\Domains\Agents\Enums\OperationalDepartment;
use App\Domains\Agents\Models\Agent;
use App\Domains\FollowUp\Actions\RecordFollowUpAttemptAction;
use App\Domains\FollowUp\Enums\FollowUpOutcome;
use App\Domains\FollowUp\Enums\FollowUpTarget;
use App\Domains\FollowUp\Models\FollowUpCase;
use App\Domains\Orders\Actions\CreateOrderAction;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Products\Actions\CreateProductAction;
use App\Models\User;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

it('blocks non-suivi users from followup workspace and resolved cases', function (): void {
    $this->get('/agent/followup')->assertRedirect('/login');
    $this->get('/agent/followup/resolved')->assertRedirect('/login');

    $confirmateurOnly = User::factory()->create();
    Agent::query()->create([
        'ulid' => (string) Str::ulid(),
        'user_id' => $confirmateurOnly->id,
        'scope' => AgentScope::PlatformShared,
        'departments' => [OperationalDepartment::Confirmation->value],
        'availability' => AgentAvailability::Available,
        'max_active_assignments' => 5,
        'is_active' => true,
    ]);

    $this->actingAs($confirmateurOnly)
        ->get('/agent/followup')
        ->assertForbidden();

    $this->actingAs($confirmateurOnly)
        ->get('/agent/followup/resolved')
        ->assertForbidden();

    $this->actingAs($confirmateurOnly)
        ->post('/agent/followup/demo-assign')
        ->assertForbidden();
});

it('allows suivi agents to access workspace, update availability, pick an order, and list resolved cases', function (): void {
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Suivi Org']);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Suivi Parcel Product',
        'price_minor' => 280000,
        'initial_stock' => 10,
    ]);
    $variant = $product->variants()->firstOrFail();

    app(CreateOrderAction::class)->execute($org, [
        'customer_name' => 'Nabil Haddad',
        'customer_phone' => '0550778899',
        'items' => [
            ['product_variant_id' => $variant->id, 'quantity' => 1],
        ],
    ], $owner);

    $suiviUser = User::factory()->create();
    $agent = Agent::query()->create([
        'ulid' => (string) Str::ulid(),
        'user_id' => $suiviUser->id,
        'organization_id' => $org->id,
        'scope' => AgentScope::Organization,
        'departments' => [OperationalDepartment::Followup->value],
        'availability' => AgentAvailability::Offline,
        'max_active_assignments' => 5,
        'is_active' => true,
    ]);

    $this->actingAs($suiviUser)
        ->get('/agent/followup')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('agent/followup/workspace')
            ->has('stats')
            ->where('agent.ulid', $agent->ulid)
        );

    $this->actingAs($suiviUser)
        ->patch('/agent/availability', ['availability' => AgentAvailability::Available->value])
        ->assertRedirect();

    $this->actingAs($suiviUser)
        ->post('/agent/followup/demo-assign')
        ->assertRedirect();

    $case = FollowUpCase::query()->firstOrFail();

    app(RecordFollowUpAttemptAction::class)->execute(
        followUpCase: $case,
        agent: $agent,
        target: FollowUpTarget::Customer,
        outcome: FollowUpOutcome::RedeliveryScheduled,
        notes: 'Customer requested evening delivery',
        actor: $suiviUser,
    );

    $this->actingAs($suiviUser)
        ->get('/agent/followup/resolved')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('agent/followup/resolved')
            ->has('cases', 1)
        );
});
