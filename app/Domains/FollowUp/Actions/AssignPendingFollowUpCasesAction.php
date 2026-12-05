<?php

declare(strict_types=1);

namespace App\Domains\FollowUp\Actions;

use App\Domains\Agents\Enums\AgentAvailability;
use App\Domains\Agents\Enums\AgentScope;
use App\Domains\Agents\Enums\OperationalDepartment;
use App\Domains\Agents\Models\Agent;
use App\Domains\Confirmation\Enums\ConfirmationPoolType;
use App\Domains\FollowUp\Enums\FollowUpCaseStatus;
use App\Domains\FollowUp\Models\FollowUpAssignment;
use App\Domains\FollowUp\Models\FollowUpCase;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

/**
 * Tenant-fair round-robin assignment for FollowUp cases using PostgreSQL FOR UPDATE SKIP LOCKED.
 */
final class AssignPendingFollowUpCasesAction
{
    public const int DEFAULT_EXPIRATION_MINUTES = 60;

    public function execute(
        ConfirmationPoolType $poolType,
        ?int $organizationId = null,
        int $expirationMinutes = self::DEFAULT_EXPIRATION_MINUTES,
    ): int {
        $poolKey = $poolType === ConfirmationPoolType::SouknetShared
            ? 'followup:souknet_shared'
            : "followup:merchant:{$organizationId}";

        $now = now()->utc();

        FollowUpCase::query()
            ->where('pool_type', $poolType)
            ->when($organizationId !== null, static fn ($q) => $q->where('organization_id', $organizationId))
            ->where('status', FollowUpCaseStatus::Scheduled)
            ->where('next_eligible_at', '<=', $now)
            ->update([
                'status' => FollowUpCaseStatus::Open,
                'priority' => DB::raw('priority + 5'),
            ]);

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
            ->filter(static fn (Agent $agent): bool => $agent->belongsToDepartment(OperationalDepartment::Followup))
            ->values();

        if ($agents->isEmpty()) {
            return 0;
        }

        /** @var array<int, int> $remainingCapacity */
        $remainingCapacity = [];
        foreach ($agents as $agent) {
            $activeCount = FollowUpAssignment::query()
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
                if ($remainingCapacity === []) {
                    break;
                }
                arsort($remainingCapacity);
                $agentId = array_key_first($remainingCapacity);

                $targetOrgId = $this->pickNextFairOrganizationId($poolType, $organizationId, $lastOrgId, $now);
                if ($targetOrgId === null) {
                    break;
                }

                $agent = $agentsById->get($agentId);
                $scopedStoreIds = $poolType === ConfirmationPoolType::Merchant && $agent !== null
                    ? $agent->scopedStoreIds()
                    : [];

                $case = FollowUpCase::query()
                    ->where('pool_type', $poolType)
                    ->where('organization_id', $targetOrgId)
                    ->where('status', FollowUpCaseStatus::Open)
                    ->where('next_eligible_at', '<=', $now)
                    ->when($scopedStoreIds !== [], static function ($q) use ($scopedStoreIds): void {
                        $q->whereHas('order', static fn ($orderQuery) => $orderQuery->whereIn('store_id', $scopedStoreIds));
                    })
                    ->orderByDesc('priority')
                    ->orderBy('next_eligible_at')
                    ->orderBy('id')
                    ->lock('FOR UPDATE SKIP LOCKED')
                    ->first();

                if ($case === null) {
                    if ($scopedStoreIds !== []) {
                        unset($remainingCapacity[$agentId]);
                    }
                    $lastOrgId = $targetOrgId;

                    continue;
                }

                FollowUpAssignment::query()->create([
                    'organization_id' => $case->organization_id,
                    'followup_case_id' => $case->id,
                    'agent_id' => $agentId,
                    'assigned_at' => $now,
                    'expires_at' => $now->copy()->addMinutes($expirationMinutes),
                ]);

                $case->update(['status' => FollowUpCaseStatus::Assigned]);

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

    private function pickNextFairOrganizationId(
        ConfirmationPoolType $poolType,
        ?int $scopedOrgId,
        int $lastOrgId,
        CarbonInterface $now,
    ): ?int {
        if ($scopedOrgId !== null) {
            return $scopedOrgId;
        }

        $nextGreater = FollowUpCase::query()
            ->where('pool_type', $poolType)
            ->where('status', FollowUpCaseStatus::Open)
            ->where('next_eligible_at', '<=', $now)
            ->where('organization_id', '>', $lastOrgId)
            ->min('organization_id');

        if ($nextGreater !== null) {
            return (int) $nextGreater;
        }

        $wrapped = FollowUpCase::query()
            ->where('pool_type', $poolType)
            ->where('status', FollowUpCaseStatus::Open)
            ->where('next_eligible_at', '<=', $now)
            ->min('organization_id');

        return $wrapped !== null ? (int) $wrapped : null;
    }
}
