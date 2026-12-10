<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Agents\Enums\AgentAvailability;
use App\Domains\Agents\Enums\AgentScope;
use App\Domains\Agents\Models\Agent;
use App\Domains\Authorization\Support\EntitlementChecker;
use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Confirmation\Actions\AssignPendingConfirmationTasksAction;
use App\Domains\Confirmation\Enums\ConfirmationMode;
use App\Domains\Confirmation\Enums\ConfirmationPoolType;
use App\Domains\Confirmation\Models\ConfirmationTask;
use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Models\OrganizationMembership;
use App\Domains\Stores\Models\Store;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ConfirmationDashboardController extends Controller
{
    public function index(TenantContext $tenantContext, EntitlementChecker $entitlementChecker): Response
    {
        $organization = $tenantContext->organizationOrFail();
        $user = request()->user();
        abort_unless($user !== null && $user->hasOrganizationPermission($organization, 'confirmation.view_queue'), 403);

        /** @var array<string, mixed> $confSettings */
        $confSettings = is_array($organization->settings['confirmation'] ?? null)
            ? $organization->settings['confirmation']
            : [];

        $storeId = $tenantContext->storeId();

        $tasks = ConfirmationTask::query()
            ->with(['order:id,ulid,reference,customer_name,customer_phone,total_minor,currency_code', 'activeAssignment.agent.user:id,name'])
            ->where('organization_id', $organization->id)
            ->when($storeId !== null, static fn ($q) => $q->whereHas('order', static fn ($oq) => $oq->where('store_id', $storeId)))
            ->orderByDesc('priority')
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(static fn (ConfirmationTask $task): array => [
                'ulid' => $task->ulid,
                'order_ulid' => $task->order->ulid ?? '',
                'order_reference' => $task->order->reference ?? '',
                'customer_name' => $task->order->customer_name ?? '',
                'customer_phone' => $task->order->customer_phone ?? '',
                'total_minor' => $task->order->total_minor ?? 0,
                'currency_code' => $task->order->currency_code ?? 'DZD',
                'pool_type' => $task->pool_type->value,
                'status' => $task->status->value,
                'priority' => $task->priority,
                'attempt_count' => $task->attempt_count,
                'max_attempts' => $task->max_attempts,
                'assigned_agent_name' => $task->activeAssignment->agent->user->name ?? null,
                'next_eligible_at' => $task->next_eligible_at->toIso8601String(),
            ])
            ->all();

        $agents = Agent::query()
            ->with('user:id,name,email')
            ->where('organization_id', $organization->id)
            ->where('scope', AgentScope::Organization)
            ->orderBy('id')
            ->get()
            ->map(static fn (Agent $agent): array => [
                'ulid' => $agent->ulid,
                'name' => $agent->user->name ?? '',
                'email' => $agent->user->email ?? '',
                'is_active' => $agent->is_active,
                'availability' => $agent->availability->value,
                'max_active_assignments' => $agent->max_active_assignments,
                'scoped_store_ids' => $agent->scopedStoreIds(),
            ])
            ->all();

        $stores = Store::query()
            ->where('organization_id', $organization->id)
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(static fn (Store $store): array => ['id' => $store->id, 'name' => $store->name])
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

        return Inertia::render('dashboard/confirmation/index', [
            'settings' => [
                'mode' => is_string($confSettings['mode'] ?? null) ? $confSettings['mode'] : ConfirmationMode::None->value,
                'max_attempts' => is_int($confSettings['max_attempts'] ?? null) ? $confSettings['max_attempts'] : 3,
                'expiration_minutes' => is_int($confSettings['expiration_minutes'] ?? null) ? $confSettings['expiration_minutes'] : 60,
            ],
            'canUseSouknetShared' => $entitlementChecker->hasFeature($organization, 'souknet_confirmation'),
            'canManageSettings' => $user->hasOrganizationPermission($organization, 'confirmation.manage_settings'),
            'canAssign' => $user->hasOrganizationPermission($organization, 'confirmation.assign'),
            'tasks' => $tasks,
            'agents' => $agents,
            'members' => $members,
            'stores' => $stores,
        ]);
    }

    public function updateSettings(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        $user = $request->user();
        abort_unless($user !== null && $user->hasOrganizationPermission($organization, 'confirmation.manage_settings'), 403);

        /** @var array{mode: string, max_attempts: int, expiration_minutes: int} $validated */
        $validated = $request->validate([
            'mode' => ['required', 'string', Rule::in(array_map(static fn (ConfirmationMode $m): string => $m->value, ConfirmationMode::cases()))],
            'max_attempts' => ['required', 'integer', 'min:1', 'max:10'],
            'expiration_minutes' => ['required', 'integer', 'min:5', 'max:480'],
        ]);

        $settings = $organization->settings;
        $settings['confirmation'] = $validated;
        $organization->update(['settings' => $settings]);

        return back()->with('status', 'Confirmation settings updated.');
    }

    public function enrollAgent(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $organization = $tenantContext->organizationOrFail();
        $user = $request->user();
        abort_unless($user !== null && $user->hasOrganizationPermission($organization, 'confirmation.manage_settings'), 403);

        /** @var array{user_id: int, max_active_assignments?: int, scoped_store_ids?: list<int>} $validated */
        $validated = $request->validate([
            'user_id' => ['required', 'integer'],
            'max_active_assignments' => ['sometimes', 'integer', 'min:1', 'max:20'],
            'scoped_store_ids' => ['sometimes', 'array'],
            'scoped_store_ids.*' => ['integer'],
        ]);

        $isMember = OrganizationMembership::query()
            ->where('organization_id', $organization->id)
            ->where('user_id', $validated['user_id'])
            ->where('status', MembershipStatus::Active)
            ->exists();

        abort_unless($isMember, 422, 'Selected user is not an active member of this organization.');

        $scopedStoreIds = [];
        if (isset($validated['scoped_store_ids']) && $validated['scoped_store_ids'] !== []) {
            $scopedStoreIds = Store::query()
                ->where('organization_id', $organization->id)
                ->whereIn('id', $validated['scoped_store_ids'])
                ->pluck('id')
                ->map(static fn (mixed $id): int => (int) $id)
                ->values()
                ->all();
        }

        Agent::query()->updateOrCreate(
            [
                'organization_id' => $organization->id,
                'user_id' => $validated['user_id'],
                'scope' => AgentScope::Organization,
            ],
            [
                'ulid' => (string) Str::ulid(),
                'departments' => ['confirmation'],
                'scoped_store_ids' => $scopedStoreIds !== [] ? $scopedStoreIds : null,
                'is_active' => true,
                'availability' => AgentAvailability::Available,
                'max_active_assignments' => $validated['max_active_assignments'] ?? 3,
            ],
        );

        return back()->with('status', 'Confirmation agent enrolled.');
    }

    public function dispatchQueue(
        Request $request,
        TenantContext $tenantContext,
        AssignPendingConfirmationTasksAction $assign,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        $user = $request->user();
        abort_unless($user !== null && $user->hasOrganizationPermission($organization, 'confirmation.assign'), 403);

        $assigned = $assign->execute(ConfirmationPoolType::Merchant, $organization->id);

        return back()->with('status', "Assigned {$assigned} confirmation task(s).");
    }
}
