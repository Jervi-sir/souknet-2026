<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Agents\Enums\AgentAvailability;
use App\Domains\Agents\Enums\AgentScope;
use App\Domains\Agents\Models\Agent;
use App\Domains\Authorization\Support\EntitlementChecker;
use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Confirmation\Enums\ConfirmationPoolType;
use App\Domains\FollowUp\Actions\AssignPendingFollowUpCasesAction;
use App\Domains\FollowUp\Enums\FollowUpMode;
use App\Domains\FollowUp\Models\FollowUpCase;
use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Models\OrganizationMembership;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class FollowUpDashboardController extends Controller
{
    public function index(TenantContext $tenantContext, EntitlementChecker $entitlementChecker): Response
    {
        $organization = $tenantContext->organizationOrFail();
        $user = request()->user();
        abort_unless($user !== null && $user->hasOrganizationPermission($organization, 'followup.view_cases'), 403);

        /** @var array<string, mixed> $fuSettings */
        $fuSettings = is_array($organization->settings['followup'] ?? null)
            ? $organization->settings['followup']
            : [];

        $storeId = $tenantContext->storeId();

        $cases = FollowUpCase::query()
            ->with(['order:id,ulid,reference,customer_name,customer_phone', 'shipment:id,tracking_number,status', 'activeAssignment.agent.user:id,name'])
            ->where('organization_id', $organization->id)
            ->when($storeId !== null, static fn ($q) => $q->whereHas('order', static fn ($oq) => $oq->where('store_id', $storeId)))
            ->orderByDesc('priority')
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(static fn (FollowUpCase $case): array => [
                'ulid' => $case->ulid,
                'order_ulid' => $case->order->ulid ?? '',
                'order_reference' => $case->order->reference ?? '',
                'customer_name' => $case->order->customer_name ?? '',
                'customer_phone' => $case->order->customer_phone ?? '',
                'tracking_number' => $case->shipment->tracking_number ?? null,
                'shipment_status' => $case->shipment?->status->value,
                'reason' => $case->reason->label(),
                'status' => $case->status->value,
                'pool_type' => $case->pool_type->value,
                'attempt_count' => $case->attempt_count,
                'assigned_agent_name' => $case->activeAssignment->agent->user->name ?? null,
            ])
            ->all();

        $members = OrganizationMembership::query()
            ->with('user:id,name,email')
            ->where('organization_id', $organization->id)
            ->where('status', MembershipStatus::Active)
            ->get()
            ->map(static fn (OrganizationMembership $m): array => [
                'user_id' => $m->user_id,
                'name' => $m->user->name ?? '',
                'email' => $m->user->email ?? '',
            ])
            ->all();

        return Inertia::render('dashboard/followup/index', [
            'mode' => is_string($fuSettings['mode'] ?? null) ? $fuSettings['mode'] : FollowUpMode::Disabled->value,
            'canUseSouknetShared' => $entitlementChecker->hasFeature($organization, 'souknet_followup'),
            'canManageSettings' => $user->hasOrganizationPermission($organization, 'followup.manage_settings'),
            'canAssign' => $user->hasOrganizationPermission($organization, 'followup.assign'),
            'cases' => $cases,
            'members' => $members,
        ]);
    }

    public function updateSettings(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        $user = $request->user();
        abort_unless($user !== null && $user->hasOrganizationPermission($organization, 'followup.manage_settings'), 403);

        /** @var array{mode: string} $validated */
        $validated = $request->validate([
            'mode' => ['required', 'string', Rule::in(array_map(static fn (FollowUpMode $m): string => $m->value, FollowUpMode::cases()))],
        ]);

        $settings = $organization->settings;
        $settings['followup'] = $validated;
        $organization->update(['settings' => $settings]);

        return back()->with('status', 'Follow-up settings updated.');
    }

    public function enrollAgent(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        $user = $request->user();
        abort_unless($user !== null && $user->hasOrganizationPermission($organization, 'followup.manage_settings'), 403);

        /** @var array{user_id: int} $validated */
        $validated = $request->validate([
            'user_id' => ['required', 'integer'],
        ]);

        $isMember = OrganizationMembership::query()
            ->where('organization_id', $organization->id)
            ->where('user_id', $validated['user_id'])
            ->where('status', MembershipStatus::Active)
            ->exists();

        abort_unless($isMember, 422);

        $existing = Agent::query()
            ->where('organization_id', $organization->id)
            ->where('user_id', $validated['user_id'])
            ->where('scope', AgentScope::Organization)
            ->first();

        if ($existing !== null) {
            $departments = array_values(array_unique([...$existing->departments, 'followup']));
            $existing->update(['departments' => $departments, 'is_active' => true]);
        } else {
            Agent::query()->create([
                'ulid' => (string) Str::ulid(),
                'organization_id' => $organization->id,
                'user_id' => $validated['user_id'],
                'scope' => AgentScope::Organization,
                'departments' => ['followup'],
                'is_active' => true,
                'availability' => AgentAvailability::Available,
                'max_active_assignments' => 3,
            ]);
        }

        return back()->with('status', 'Follow-up agent enrolled.');
    }

    public function dispatchQueue(
        Request $request,
        TenantContext $tenantContext,
        AssignPendingFollowUpCasesAction $assign,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        $user = $request->user();
        abort_unless($user !== null && $user->hasOrganizationPermission($organization, 'followup.assign'), 403);

        $assigned = $assign->execute(ConfirmationPoolType::Merchant, $organization->id);

        return back()->with('status', "Assigned {$assigned} follow-up case(s).");
    }
}
