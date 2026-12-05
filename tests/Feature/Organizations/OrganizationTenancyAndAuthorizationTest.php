<?php

declare(strict_types=1);

use App\Domains\Authorization\Models\AuditLog;
use App\Domains\Authorization\Support\EntitlementChecker;
use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Organizations\Actions\TransferOrganizationOwnershipAction;
use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Enums\OrganizationRole;
use App\Domains\Organizations\Models\OrganizationMembership;
use App\Models\User;

test('authenticated user can create an organization and becomes its active owner with audit log', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post(route('organizations.store'), [
        'name' => 'Atlas Commerce DZ',
        'slug' => 'atlas-commerce-dz',
        'default_currency_code' => 'DZD',
        'default_locale' => 'ar',
    ]);

    $response->assertRedirect(route('dashboard'));

    $organization = $user->organizations()->firstOrFail();

    expect($organization->name)->toBe('Atlas Commerce DZ')
        ->and($organization->owner_id)->toBe($user->id)
        ->and($user->activeMembershipFor($organization)?->role)->toBe(OrganizationRole::Owner)
        ->and(AuditLog::query()->where('action', 'organization.created')->where('organization_id', $organization->id)->exists())->toBeTrue();

    $this->actingAs($user)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('tenancy.currentOrganization.ulid', $organization->ulid)
            ->where('tenancy.currentOrganization.name', 'Atlas Commerce DZ')
            ->has('tenancy.organizations', 1));
});

test('user without an organization is redirected to onboarding on tenant-required routes', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('organizations.settings.edit'))
        ->assertRedirect(route('organizations.onboarding'));
});

test('tenant isolation blocks switching to or mutating another organizations members', function () {
    $ownerA = User::factory()->create();
    $ownerB = User::factory()->create();
    $memberA = User::factory()->create();

    $createOrg = app(CreateOrganizationAction::class);
    $orgA = $createOrg->execute($ownerA, ['name' => 'Org Alpha']);
    $orgB = $createOrg->execute($ownerB, ['name' => 'Org Beta']);

    $membershipA = OrganizationMembership::factory()->create([
        'organization_id' => $orgA->id,
        'user_id' => $memberA->id,
        'role' => OrganizationRole::SalesOperator,
    ]);

    // Owner B cannot switch into Org A
    $this->actingAs($ownerB)
        ->post(route('organizations.switch'), ['organization_ulid' => $orgA->ulid])
        ->assertForbidden();

    // Owner B cannot update or delete Org A's membership even with its numeric ID
    $this->actingAs($ownerB)
        ->withSession([TenantContext::SESSION_KEY => $orgB->id])
        ->patch(route('organizations.members.update', $membershipA), [
            'role' => OrganizationRole::Admin->value,
        ])
        ->assertNotFound();

    $this->actingAs($ownerB)
        ->withSession([TenantContext::SESSION_KEY => $orgB->id])
        ->delete(route('organizations.members.destroy', $membershipA))
        ->assertNotFound();

    expect($membershipA->fresh()?->role)->toBe(OrganizationRole::SalesOperator);
});

test('rbac enforces permissions separately from entitlements and honors direct overrides', function () {
    $owner = User::factory()->create();
    $salesUser = User::factory()->create();
    $newUser = User::factory()->create();

    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Sahara Goods']);

    $salesMembership = OrganizationMembership::factory()->create([
        'organization_id' => $org->id,
        'user_id' => $salesUser->id,
        'role' => OrganizationRole::SalesOperator,
    ]);

    // SalesOperator can view settings, but cannot update settings or add members
    $this->actingAs($salesUser)
        ->withSession([TenantContext::SESSION_KEY => $org->id])
        ->get(route('organizations.settings.edit'))
        ->assertOk();

    $this->actingAs($salesUser)
        ->withSession([TenantContext::SESSION_KEY => $org->id])
        ->patch(route('organizations.settings.update'), [
            'name' => 'Hacked Name',
            'slug' => $org->slug,
            'default_locale' => 'ar',
            'timezone' => 'Africa/Algiers',
        ])
        ->assertForbidden();

    $this->actingAs($salesUser)
        ->withSession([TenantContext::SESSION_KEY => $org->id])
        ->post(route('organizations.members.store'), [
            'email' => $newUser->email,
            'role' => OrganizationRole::SalesOperator->value,
        ])
        ->assertForbidden();

    // Direct permission grant & revoke overrides
    $salesMembership->update(['permissions_granted' => ['organizations.update']]);
    expect($salesMembership->fresh()?->hasPermission('organizations.update'))->toBeTrue();

    $salesMembership->update(['permissions_revoked' => ['orders.create']]);
    expect($salesMembership->fresh()?->hasPermission('orders.create'))->toBeFalse();

    // EntitlementChecker evaluates independently of RBAC
    $checker = app(EntitlementChecker::class);
    expect($checker->hasFeature($org, 'souknet_confirmation'))->toBeTrue();

    $org->update(['settings' => ['entitlements' => ['souknet_confirmation' => false]]]);
    expect($checker->hasFeature($org->fresh(), 'souknet_confirmation'))->toBeFalse();
});

test('ownership transfer atomically updates single active owner and writes audit log', function () {
    $owner = User::factory()->create();
    $admin = User::factory()->create();

    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Oran Traders']);

    OrganizationMembership::factory()->admin()->create([
        'organization_id' => $org->id,
        'user_id' => $admin->id,
    ]);

    $updatedOrg = app(TransferOrganizationOwnershipAction::class)->execute($org, $owner, $admin);

    expect($updatedOrg->owner_id)->toBe($admin->id)
        ->and($owner->activeMembershipFor($updatedOrg)?->role)->toBe(OrganizationRole::Admin)
        ->and($admin->activeMembershipFor($updatedOrg)?->role)->toBe(OrganizationRole::Owner)
        ->and(
            OrganizationMembership::query()
                ->where('organization_id', $updatedOrg->id)
                ->where('role', OrganizationRole::Owner)
                ->where('status', MembershipStatus::Active)
                ->count()
        )->toBe(1)
        ->and(AuditLog::query()->where('action', 'organization.ownership_transferred')->exists())->toBeTrue();
});

test('locale switcher persists arabic rtl preference', function () {
    $response = $this->post(route('locale.update'), ['locale' => 'ar']);

    $response->assertRedirect();
    $response->assertPlainCookie('locale', 'ar');

    $this->withUnencryptedCookie('locale', 'ar')
        ->get(route('home'))
        ->assertOk()
        ->assertSee('dir="rtl"', false);
});
