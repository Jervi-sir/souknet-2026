<?php

declare(strict_types=1);

namespace App\Domains\FollowUp\Actions;

use App\Domains\Agents\Models\Agent;
use App\Domains\FollowUp\Enums\FollowUpCaseStatus;
use App\Domains\FollowUp\Enums\FollowUpOutcome;
use App\Domains\FollowUp\Enums\FollowUpTarget;
use App\Domains\FollowUp\Models\FollowUpAssignment;
use App\Domains\FollowUp\Models\FollowUpAttempt;
use App\Domains\FollowUp\Models\FollowUpCase;
use App\Domains\Orders\Actions\RecordOrderTimelineEventAction;
use App\Domains\Orders\Models\Order;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * Records an immutable FollowUp attempt (targeting customer or carrier).
 * Strictly preserves BR-22: resolving/closing a follow-up case NEVER mutates shipments.status.
 */
final class RecordFollowUpAttemptAction
{
    public function __construct(
        private readonly RecordOrderTimelineEventAction $recordTimeline,
    ) {}

    public function execute(
        FollowUpCase $followUpCase,
        Agent $agent,
        FollowUpTarget $target,
        FollowUpOutcome $outcome,
        ?string $notes = null,
        ?Carbon $callbackAt = null,
        ?User $actor = null,
    ): FollowUpAttempt {
        return DB::transaction(function () use ($followUpCase, $agent, $target, $outcome, $notes, $callbackAt, $actor): FollowUpAttempt {
            $lockedCase = FollowUpCase::query()->lockForUpdate()->findOrFail($followUpCase->id);

            $activeAssignment = FollowUpAssignment::query()
                ->where('followup_case_id', $lockedCase->id)
                ->where('agent_id', $agent->id)
                ->whereNull('released_at')
                ->lockForUpdate()
                ->first();

            if ($activeAssignment === null) {
                throw new InvalidArgumentException('This follow-up case is not actively assigned to you.');
            }

            $now = now()->utc();

            $attempt = FollowUpAttempt::query()->create([
                'organization_id' => $lockedCase->organization_id,
                'followup_case_id' => $lockedCase->id,
                'agent_id' => $agent->id,
                'target' => $target,
                'outcome' => $outcome,
                'notes' => $notes,
                'callback_at' => $callbackAt?->utc(),
                'created_at' => $now,
            ]);

            $nextAttemptCount = $lockedCase->attempt_count + 1;
            $order = Order::query()->find($lockedCase->order_id);

            if ($outcome->resolvesCase()) {
                $activeAssignment->update(['released_at' => $now, 'release_reason' => 'resolved']);
                $lockedCase->update([
                    'status' => FollowUpCaseStatus::Resolved,
                    'attempt_count' => $nextAttemptCount,
                    'resolution_summary' => $notes ?? $outcome->label(),
                    'resolved_at' => $now,
                ]);
            } elseif ($outcome === FollowUpOutcome::Escalated) {
                $activeAssignment->update(['released_at' => $now, 'release_reason' => 'escalated']);
                $lockedCase->update([
                    'status' => FollowUpCaseStatus::Escalated,
                    'attempt_count' => $nextAttemptCount,
                ]);
            } elseif ($outcome === FollowUpOutcome::CallbackRequested || $outcome === FollowUpOutcome::NoAnswer) {
                $scheduledTime = $callbackAt !== null ? $callbackAt->utc() : $now->copy()->addHours(2);
                $activeAssignment->update(['released_at' => $now, 'release_reason' => 'scheduled']);
                $lockedCase->update([
                    'status' => FollowUpCaseStatus::Scheduled,
                    'attempt_count' => $nextAttemptCount,
                    'next_eligible_at' => $scheduledTime,
                ]);
            } else {
                $activeAssignment->update(['released_at' => $now, 'release_reason' => 'closed']);
                $lockedCase->update([
                    'status' => FollowUpCaseStatus::Closed,
                    'attempt_count' => $nextAttemptCount,
                    'resolution_summary' => $notes ?? $outcome->label(),
                    'closed_at' => $now,
                ]);
            }

            if ($order !== null) {
                $this->recordTimeline->execute(
                    order: $order,
                    eventType: 'followup.attempt_recorded',
                    summary: "Follow-up ({$target->value}): {$outcome->label()}.",
                    actor: $actor,
                    metadata: ['case_ulid' => $lockedCase->ulid, 'outcome' => $outcome->value],
                );
            }

            return $attempt;
        });
    }
}
