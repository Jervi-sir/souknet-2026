<?php

declare(strict_types=1);

namespace App\Http\Controllers\Organizations;

use App\Domains\Authorization\Support\AuditLogger;
use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Enums\OrganizationRole;
use App\Domains\Organizations\Models\OrganizationMembership;
use App\Http\Controllers\Controller;
use App\Http\Requests\Organizations\AddOrganizationMemberRequest;
use App\Http\Requests\Organizations\UpdateOrganizationMemberRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class OrganizationMemberController extends Controller
{
    public function index(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('view', $organization);

        $members = OrganizationMembership::query()
            ->with('user:id,name,email')
            ->where('organization_id', $organization->id)
            ->orderBy('id')
            ->get()
            ->map(static fn (OrganizationMembership $membership): array => [
                'id' => $membership->id,
                'user_id' => $membership->user_id,
                'name' => $membership->user->name ?? '',
                'email' => $membership->user->email ?? '',
                'role' => $membership->role->value,
                'role_label' => $membership->role->label(),
                'status' => $membership->status->value,
                'joined_at' => $membership->joined_at?->toIso8601String(),
                'is_owner' => $membership->role === OrganizationRole::Owner,
            ])
            ->all();

        $assignableRoles = array_map(
            static fn (OrganizationRole $role): array => [
                'value' => $role->value,
                'label' => $role->label(),
            ],
            OrganizationRole::assignableRoles(),
        );

        return Inertia::render('dashboard/organizations/members', [
            'members' => $members,
            'assignableRoles' => $assignableRoles,
            'canManageMembers' => Gate::allows('manageMembers', $organization),
        ]);
    }

    public function store(
        AddOrganizationMemberRequest $request,
        TenantContext $tenantContext,
        AuditLogger $auditLogger,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('manageMembers', $organization);

        /** @var string $email */
        $email = $request->validated('email');
        /** @var string $roleValue */
        $roleValue = $request->validated('role');

        $targetUser = User::query()->where('email', $email)->firstOrFail();

        $existing = OrganizationMembership::query()
            ->where('organization_id', $organization->id)
            ->where('user_id', $targetUser->id)
            ->first();

        if ($existing !== null) {
            return back()->withErrors(['email' => 'This user is already a member of the organization.']);
        }

        $membership = OrganizationMembership::query()->create([
            'organization_id' => $organization->id,
            'user_id' => $targetUser->id,
            'role' => OrganizationRole::from($roleValue),
            'status' => MembershipStatus::Active,
            'invited_by' => $request->user()?->id,
            'joined_at' => now()->utc(),
        ]);

        $auditLogger->record(
            action: 'organization.member_added',
            actor: $request->user(),
            organization: $organization,
            auditable: $membership,
            metadata: ['target_user_id' => $targetUser->id, 'role' => $roleValue],
            request: $request,
        );

        return back()->with('status', 'Team member added.');
    }

    public function update(
        UpdateOrganizationMemberRequest $request,
        OrganizationMembership $membership,
        TenantContext $tenantContext,
        AuditLogger $auditLogger,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('manageMembers', $organization);

        abort_unless($membership->organization_id === $organization->id, 404);
        abort_if($membership->role === OrganizationRole::Owner, 403, 'Owner role can only be changed via ownership transfer.');

        /** @var array{role: string, status?: string} $validated */
        $validated = $request->validated();

        $membership->update([
            'role' => OrganizationRole::from($validated['role']),
            'status' => isset($validated['status']) ? MembershipStatus::from($validated['status']) : $membership->status,
        ]);

        $auditLogger->record(
            action: 'organization.member_updated',
            actor: $request->user(),
            organization: $organization,
            auditable: $membership,
            metadata: $validated,
            request: $request,
        );

        return back()->with('status', 'Member updated.');
    }

    public function destroy(
        Request $request,
        OrganizationMembership $membership,
        TenantContext $tenantContext,
        AuditLogger $auditLogger,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('manageMembers', $organization);

        abort_unless($membership->organization_id === $organization->id, 404);
        abort_if($membership->role === OrganizationRole::Owner, 403, 'The organization owner cannot be removed.');

        $targetUserId = $membership->user_id;
        $membership->delete();

        $auditLogger->record(
            action: 'organization.member_removed',
            actor: $request->user(),
            organization: $organization,
            metadata: ['target_user_id' => $targetUserId],
            request: $request,
        );

        return back()->with('status', 'Member removed.');
    }
}
