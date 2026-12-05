<?php

declare(strict_types=1);

namespace App\Domains\Confirmation\Actions;

use App\Domains\Agents\Enums\AgentAvailability;
use App\Domains\Agents\Enums\AgentScope;
use App\Domains\Agents\Enums\OperationalDepartment;
use App\Domains\Agents\Models\Agent;
use App\Domains\Confirmation\Enums\ConfirmationPoolType;
use App\Domains\Confirmation\Models\ConfirmationAssignment;
use App\Domains\Confirmation\Models\ConfirmationTask;
use App\Domains\Orders\Enums\ConfirmationStatus;
use App\Domains\Orders\Models\Order;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

/**
 * Concurrency-safe, starvation-free tenant-fair round-robin confirmation assignment (BR-19, BR-20, TD-04).
 *
 * For shared Souknet pools, iterates organizations in round-robin order using a persistent
 * `fair_queue_cursors` pointer so high-volume merchants can never starve smaller merchants.
 * Uses PostgreSQL `FOR UPDATE SKIP LOCKED` + partial unique active-assignment index.
 */
final class AssignPendingConfirmationTasksAction
{
    public const int DEFAULT_EXPIRATION_MINUTES = 60;

    /**
     * Assigns eligible queued tasks (and due scheduled callbacks) to available agents in a pool.
     *
     * @return int Number of tasks assigned
     */
    public function execute(
        ConfirmationPoolType $poolType,
        ?int $organizationId = null,
        int $expirationMinutes = self::DEFAULT_EXPIRATION_MINUTES,
    ): int {
        $poolKey = $poolType === ConfirmationPoolType::SouknetShared
            ? 'confirmation:souknet_shared'
            : "confirmation:merchant:{$organizationId}";

        $now = now()->utc();

        // Promote due scheduled callbacks back into queued status first.
        ConfirmationTask::query()
            ->where('pool_type', $poolType)
            ->when($organizationId !== null, static fn ($q) => $q->where('organization_id', $organizationId))
            ->where('status', ConfirmationStatus::Scheduled)
            ->where('next_eligible_at', '<=', $now)
            ->update([
                'status' => ConfirmationStatus::Queued,
                'priority' => DB::raw('priority + 5'),
            ]);

        // Find eligible available agents for this pool.
        $agents = Agent::query()
            ->where('is_active', true)
            ->where('availability', AgentAvailability::Available)
            ->when(
                $poolType === ConfirmationPoolType::SouknetShared,
                static fn ($q) => $q->where('scope', AgentScope::PlatformShared),
                static fn ($q) => $q->where('scope', AgentScope::Organization)->where('organization_id', $organizationId),
            )
            ->orderBy('id')
            ->get()
            ->filter(static fn (Agent $agent): bool => $agent->belongsToDepartment(OperationalDepartment::Confirmation))
            ->values();

        if ($agents->isEmpty()) {
            return 0;
        }

        // Compute remaining capacity per agent.
        /** @var array<int, int> $remainingCapacity */
        $remainingCapacity = [];
        foreach ($agents as $agent) {
            $activeCount = ConfirmationAssignment::query()
                ->where('agent_id', $agent->id)
                ->whereNull('released_at')
                ->count();

            $slots = $agent->max_active_assignments - $activeCount;
            if ($slots > 0) {
                $remainingCapacity[$agent->id] = $slots;
            }
        }

        if ($remainingCapacity === []) {
            return 0;
        }

        $agentsById = $agents->keyBy('id');

        $totalSlots = array_sum($remainingCapacity);

        return DB::transaction(function () use (
            $poolType,
            $poolKey,
            $organizationId,
            $expirationMinutes,
            $now,
            $agentsById,
            &$remainingCapacity,
            $totalSlots,
        ): int {
            $assignedCount = 0;
            $cursorRow = DB::table('fair_queue_cursors')
                ->where('pool_key', $poolKey)
                ->lockForUpdate()
                ->first();

            $lastOrgId = $cursorRow !== null ? (int) $cursorRow->last_organization_id : 0;

            for ($slot = 0; $slot < $totalSlots; $slot++) {
                $agentId = $this->pickNextAgentId($remainingCapacity);
                if ($agentId === null) {
                    break;
                }

                $targetOrgId = $this->pickNextFairOrganizationId($poolType, $organizationId, $lastOrgId, $now);
                if ($targetOrgId === null) {
                    break;
                }

                $agent = $agentsById->get($agentId);
                $scopedStoreIds = $poolType === ConfirmationPoolType::Merchant && $agent !== null
                    ? $agent->scopedStoreIds()
                    : [];

                // Lock highest-priority eligible task for the chosen organization using SKIP LOCKED.
                $task = ConfirmationTask::query()
                    ->where('pool_type', $poolType)
                    ->where('organization_id', $targetOrgId)
                    ->where('status', ConfirmationStatus::Queued)
                    ->where('next_eligible_at', '<=', $now)
                    ->when($scopedStoreIds !== [], static function ($q) use ($scopedStoreIds): void {
                        $q->whereHas('order', static fn ($orderQuery) => $orderQuery->whereIn('store_id', $scopedStoreIds));
                    })
                    ->orderByDesc('priority')
                    ->orderBy('next_eligible_at')
                    ->orderBy('id')
                    ->lock('FOR UPDATE SKIP LOCKED')
                    ->first();

                if ($task === null) {
                    if ($scopedStoreIds !== []) {
                        unset($remainingCapacity[$agentId]);
                    }
                    $lastOrgId = $targetOrgId;

                    continue;
                }

                ConfirmationAssignment::query()->create([
                    'organization_id' => $task->organization_id,
                    'confirmation_task_id' => $task->id,
                    'agent_id' => $agentId,
                    'assigned_at' => $now,
                    'expires_at' => $now->copy()->addMinutes($expirationMinutes),
                ]);

                $task->update(['status' => ConfirmationStatus::Assigned]);

                Order::query()
                    ->whereKey($task->order_id)
                    ->update(['confirmation_status' => ConfirmationStatus::Assigned]);

                $lastOrgId = $targetOrgId;
                $remainingCapacity[$agentId]--;
                if ($remainingCapacity[$agentId] <= 0) {
                    unset($remainingCapacity[$agentId]);
                }

                $assignedCount++;
            }

            DB::table('fair_queue_cursors')->upsert(
                [[
                    'pool_key' => $poolKey,
                    'last_organization_id' => $lastOrgId,
                    'updated_at' => $now,
                ]],
                ['pool_key'],
                ['last_organization_id', 'updated_at'],
            );

            return $assignedCount;
        });
    }

    /**
     * Picks the agent with the most remaining capacity to balance workload evenly.
     *
     * @param  array<int, int>  $remainingCapacity
     */
    private function pickNextAgentId(array $remainingCapacity): ?int
    {
        if ($remainingCapacity === []) {
            return null;
        }

        arsort($remainingCapacity);

        return array_key_first($remainingCapacity);
    }

    /**
     * Strict round-robin tenant selection: picks the smallest organization_id > $lastOrgId
     * with eligible queued tasks, wrapping around to the smallest eligible organization_id.
     */
    private function pickNextFairOrganizationId(
        ConfirmationPoolType $poolType,
        ?int $scopedOrgId,
        int $lastOrgId,
        CarbonInterface $now,
    ): ?int {
        if ($scopedOrgId !== null) {
            return $scopedOrgId;
        }

        $nextGreater = ConfirmationTask::query()
            ->where('pool_type', $poolType)
            ->where('status', ConfirmationStatus::Queued)
            ->where('next_eligible_at', '<=', $now)
            ->where('organization_id', '>', $lastOrgId)
            ->min('organization_id');

        if ($nextGreater !== null) {
            return (int) $nextGreater;
        }

        $wrapped = ConfirmationTask::query()
            ->where('pool_type', $poolType)
            ->where('status', ConfirmationStatus::Queued)
            ->where('next_eligible_at', '<=', $now)
            ->min('organization_id');

        return $wrapped !== null ? (int) $wrapped : null;
    }
}
