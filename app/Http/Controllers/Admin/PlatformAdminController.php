<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domains\Agents\Enums\AgentAvailability;
use App\Domains\Agents\Enums\AgentScope;
use App\Domains\Agents\Models\Agent;
use App\Domains\Authorization\Models\AuditLog;
use App\Domains\Authorization\Support\AuditLogger;
use App\Domains\Businesses\Enums\VerificationStatus;
use App\Domains\Businesses\Models\BusinessProfile;
use App\Domains\Confirmation\Actions\AssignPendingConfirmationTasksAction;
use App\Domains\Confirmation\Enums\ConfirmationPoolType;
use App\Domains\Confirmation\Models\ConfirmationTask;
use App\Domains\FollowUp\Actions\AssignPendingFollowUpCasesAction;
use App\Domains\FollowUp\Enums\FollowUpCaseStatus;
use App\Domains\FollowUp\Models\FollowUpCase;
use App\Domains\Orders\Enums\ConfirmationStatus;
use App\Domains\Organizations\Enums\OrganizationStatus;
use App\Domains\Organizations\Models\Organization;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PlatformAdminController extends Controller
{
    public function overview(Request $request): Response
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $organizations = Organization::query()
            ->with('owner:id,name,email')
            ->withCount('memberships')
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(static fn (Organization $org): array => [
                'ulid' => $org->ulid,
                'name' => $org->name,
                'slug' => $org->slug,
                'owner_name' => $org->owner->name ?? '',
                'owner_email' => $org->owner->email ?? '',
                'members_count' => $org->memberships_count,
                'status' => $org->status->value,
                'created_at' => $org->created_at?->toIso8601String(),
            ])
            ->all();

        return Inertia::render('admin/overview', [
            'metrics' => [
                'organizations' => Organization::query()->count(),
                'users' => User::query()->count(),
                'published_businesses' => BusinessProfile::query()->where('is_published', true)->count(),
                'shared_agents' => Agent::query()->where('scope', AgentScope::PlatformShared)->where('is_active', true)->count(),
                'queued_confirmations' => ConfirmationTask::query()->where('pool_type', ConfirmationPoolType::SouknetShared)->where('status', ConfirmationStatus::Queued)->count(),
                'open_followups' => FollowUpCase::query()->where('pool_type', ConfirmationPoolType::SouknetShared)->where('status', FollowUpCaseStatus::Open)->count(),
            ],
            'organizations' => $organizations,
            'canManageOrganizations' => $user->hasPlatformPermission('platform.manage_organizations'),
        ]);
    }

    public function toggleOrganizationStatus(
        Request $request,
        Organization $organization,
        AuditLogger $auditLogger,
    ): RedirectResponse {
        $previous = $organization->status;
        $next = $previous === OrganizationStatus::Active
            ? OrganizationStatus::Suspended
            : OrganizationStatus::Active;

        $organization->update(['status' => $next]);

        $auditLogger->record(
            action: 'platform.organization_status_changed',
            actor: $request->user(),
            organization: $organization,
            auditable: $organization,
            metadata: ['previous' => $previous->value, 'next' => $next->value],
            request: $request,
        );

        return back()->with('status', "Organization {$organization->name} is now {$next->value}.");
    }

    public function businesses(): Response
    {
        $businesses = BusinessProfile::query()
            ->with(['organization:id,name', 'category:id,name_en', 'wilaya:id,code,name_fr'])
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(static fn (BusinessProfile $p): array => [
                'slug' => $p->slug,
                'name' => $p->name,
                'organization_name' => $p->organization->name ?? '',
                'category' => $p->category?->name_en,
                'wilaya' => $p->wilaya !== null ? "{$p->wilaya->code} - {$p->wilaya->name_fr}" : null,
                'is_published' => $p->is_published,
                'verification_status' => $p->verification_status->value,
                'is_verified' => $p->isVerified(),
            ])
            ->all();

        return Inertia::render('admin/businesses', [
            'businesses' => $businesses,
        ]);
    }

    public function updateBusinessVerification(
        Request $request,
        BusinessProfile $businessProfile,
        AuditLogger $auditLogger,
    ): RedirectResponse {
        /** @var array{verification_status: string, is_published?: bool} $validated */
        $validated = $request->validate([
            'verification_status' => ['required', 'string', Rule::in(array_map(static fn (VerificationStatus $s): string => $s->value, VerificationStatus::cases()))],
            'is_published' => ['sometimes', 'boolean'],
        ]);

        $nextStatus = VerificationStatus::from($validated['verification_status']);
        $previousStatus = $businessProfile->verification_status;

        $businessProfile->update([
            'verification_status' => $nextStatus,
            'verified_at' => $nextStatus === VerificationStatus::Verified ? now()->utc() : null,
            'is_published' => $validated['is_published'] ?? $businessProfile->is_published,
        ]);

        $auditLogger->record(
            action: 'platform.business_moderated',
            actor: $request->user(),
            organization: $businessProfile->organization,
            auditable: $businessProfile,
            metadata: [
                'previous_verification' => $previousStatus->value,
                'next_verification' => $nextStatus->value,
                'is_published' => $businessProfile->is_published,
            ],
            request: $request,
        );

        return back()->with('status', "Business verification updated to {$nextStatus->value}.");
    }

    public function sharedAgents(): Response
    {
        $agents = Agent::query()
            ->with('user:id,name,email')
            ->where('scope', AgentScope::PlatformShared)
            ->orderByDesc('id')
            ->get()
            ->map(static fn (Agent $a): array => [
                'ulid' => $a->ulid,
                'name' => $a->user->name ?? '',
                'email' => $a->user->email ?? '',
                'departments' => $a->departments,
                'is_active' => $a->is_active,
                'availability' => $a->availability->value,
                'max_active_assignments' => $a->max_active_assignments,
            ])
            ->all();

        return Inertia::render('admin/shared-agents', [
            'agents' => $agents,
        ]);
    }

    public function storeSharedAgent(Request $request, AuditLogger $auditLogger): RedirectResponse
    {
        /** @var array{email: string, departments: list<string>, max_active_assignments?: int} $validated */
        $validated = $request->validate([
            'email' => ['required', 'email', 'exists:users,email'],
            'departments' => ['required', 'array', 'min:1'],
            'departments.*' => ['string', Rule::in(['confirmation', 'followup'])],
            'max_active_assignments' => ['sometimes', 'integer', 'min:1', 'max:20'],
        ]);

        $targetUser = User::query()->where('email', $validated['email'])->firstOrFail();

        $agent = Agent::query()->updateOrCreate(
            [
                'user_id' => $targetUser->id,
                'scope' => AgentScope::PlatformShared,
                'organization_id' => null,
            ],
            [
                'ulid' => (string) Str::ulid(),
                'departments' => array_values(array_unique($validated['departments'])),
                'is_active' => true,
                'availability' => AgentAvailability::Available,
                'max_active_assignments' => $validated['max_active_assignments'] ?? 3,
            ],
        );

        $auditLogger->record(
            action: 'platform.shared_agent_enrolled',
            actor: $request->user(),
            auditable: $agent,
            metadata: ['target_user_id' => $targetUser->id, 'departments' => $agent->departments],
            request: $request,
        );

        return back()->with('status', "Enrolled {$targetUser->name} in Souknet shared agent pool.");
    }

    public function toggleSharedAgentActive(
        Request $request,
        Agent $agent,
        AuditLogger $auditLogger,
    ): RedirectResponse {
        abort_unless($agent->scope === AgentScope::PlatformShared, 404);

        $agent->update(['is_active' => ! $agent->is_active]);

        $auditLogger->record(
            action: 'platform.shared_agent_toggled',
            actor: $request->user(),
            auditable: $agent,
            metadata: ['is_active' => $agent->is_active],
            request: $request,
        );

        return back()->with('status', $agent->is_active ? 'Shared agent activated.' : 'Shared agent deactivated.');
    }

    public function dispatchSharedQueues(
        AssignPendingConfirmationTasksAction $assignConfirmation,
        AssignPendingFollowUpCasesAction $assignFollowUp,
    ): RedirectResponse {
        $confCount = $assignConfirmation->execute(ConfirmationPoolType::SouknetShared);
        $fuCount = $assignFollowUp->execute(ConfirmationPoolType::SouknetShared);

        return back()->with('status', "Dispatched {$confCount} shared confirmation task(s) and {$fuCount} shared follow-up case(s).");
    }

    public function auditLogs(): Response
    {
        $logs = AuditLog::query()
            ->with(['actor:id,name,email', 'organization:id,name'])
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(static fn (AuditLog $log): array => [
                'id' => $log->id,
                'action' => $log->action,
                'actor_name' => $log->actor->name ?? 'System',
                'actor_email' => $log->actor?->email,
                'organization_name' => $log->organization?->name,
                'ip_address' => $log->ip_address,
                'metadata' => $log->metadata,
                'created_at' => $log->created_at->toIso8601String(),
            ])
            ->all();

        return Inertia::render('admin/audit-logs', [
            'logs' => $logs,
        ]);
    }
}
