<?php

declare(strict_types=1);

use App\Domains\Agents\Enums\AgentScope;
use App\Domains\Agents\Models\Agent;
use App\Domains\Authorization\Models\AuditLog;
use App\Domains\Businesses\Enums\VerificationStatus;
use App\Domains\Businesses\Models\BusinessProfile;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Organizations\Enums\OrganizationStatus;
use App\Domains\Platform\Enums\PlatformRole;
use App\Domains\Platform\Models\PlatformRoleAssignment;
use App\Models\User;

test('ordinary authenticated users and organization owners are forbidden from platform admin routes', function () {
    $owner = User::factory()->create();
    app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Merchant Org']);

    $this->actingAs($owner)->get(route('admin.overview'))->assertForbidden();
    $this->actingAs($owner)->get(route('admin.businesses.index'))->assertForbidden();
    $this->actingAs($owner)->get(route('admin.shared-agents.index'))->assertForbidden();
    $this->actingAs($owner)->get(route('admin.audit-logs.index'))->assertForbidden();
});

test('platform moderator can verify businesses with audit log but cannot suspend organizations or manage shared agents', function () {
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Atlas Crafts']);

    $profile = BusinessProfile::query()->create([
        'organization_id' => $org->id,
        'name' => 'Atlas Crafts',
        'slug' => 'atlas-crafts',
        'is_published' => true,
        'verification_status' => VerificationStatus::Unverified,
    ]);

    $moderator = User::factory()->create();
    PlatformRoleAssignment::query()->create([
        'user_id' => $moderator->id,
        'role' => PlatformRole::Moderator,
    ]);

    // Moderator can verify business (writes audit log + sets verified_at)
    $this->actingAs($moderator)
        ->patch(route('admin.businesses.verification', $profile), [
            'verification_status' => VerificationStatus::Verified->value,
        ])
        ->assertRedirect();

    expect($profile->fresh()?->isVerified())->toBeTrue()
        ->and(AuditLog::query()->where('action', 'platform.business_moderated')->where('actor_id', $moderator->id)->exists())->toBeTrue();

    // Moderator CANNOT suspend organizations or manage shared agents
    $this->actingAs($moderator)
        ->patch(route('admin.organizations.toggle-status', $org))
        ->assertForbidden();

    $this->actingAs($moderator)
        ->get(route('admin.shared-agents.index'))
        ->assertForbidden();
});

test('platform admin can suspend organizations, enroll global shared agents, and inspect audit logs', function () {
    $admin = User::factory()->create();
    PlatformRoleAssignment::query()->create([
        'user_id' => $admin->id,
        'role' => PlatformRole::Admin,
    ]);

    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Test Tenant']);
    $agentUser = User::factory()->create();

    // Suspend organization
    $this->actingAs($admin)
        ->patch(route('admin.organizations.toggle-status', $org))
        ->assertRedirect();

    expect($org->fresh()?->status)->toBe(OrganizationStatus::Suspended)
        ->and(AuditLog::query()->where('action', 'platform.organization_status_changed')->where('actor_id', $admin->id)->exists())->toBeTrue();

    // Enroll global Souknet shared agent
    $this->actingAs($admin)
        ->post(route('admin.shared-agents.store'), [
            'email' => $agentUser->email,
            'departments' => ['confirmation', 'followup'],
            'max_active_assignments' => 5,
        ])
        ->assertRedirect();

    $sharedAgent = Agent::query()->where('user_id', $agentUser->id)->where('scope', AgentScope::PlatformShared)->first();
    expect($sharedAgent)->not->toBeNull()
        ->and($sharedAgent?->organization_id)->toBeNull()
        ->and($sharedAgent?->max_active_assignments)->toBe(5)
        ->and(AuditLog::query()->where('action', 'platform.shared_agent_enrolled')->where('actor_id', $admin->id)->exists())->toBeTrue();

    // View audit logs
    $this->actingAs($admin)
        ->get(route('admin.audit-logs.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->has('logs'));
});
