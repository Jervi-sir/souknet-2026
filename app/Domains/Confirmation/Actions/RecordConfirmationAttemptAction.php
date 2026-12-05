<?php

declare(strict_types=1);

namespace App\Domains\Confirmation\Actions;

use App\Domains\Agents\Models\Agent;
use App\Domains\Confirmation\Enums\CallOutcome;
use App\Domains\Confirmation\Models\ConfirmationAssignment;
use App\Domains\Confirmation\Models\ConfirmationAttempt;
use App\Domains\Confirmation\Models\ConfirmationTask;
use App\Domains\Orders\Actions\CancelOrderAction;
use App\Domains\Orders\Actions\MarkOrderConfirmedAction;
use App\Domains\Orders\Actions\RecordOrderTimelineEventAction;
use App\Domains\Orders\Enums\ConfirmationStatus;
use App\Domains\Orders\Models\Order;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * Records an immutable confirmation contact attempt (BR-18) and transitions
 * both the ConfirmationTask and parent Order authoritatively.
 */
final class RecordConfirmationAttemptAction
{
    public function __construct(
        private readonly MarkOrderConfirmedAction $markOrderConfirmed,
        private readonly CancelOrderAction $cancelOrder,
        private readonly RecordOrderTimelineEventAction $recordTimeline,
    ) {}

    public function execute(
        ConfirmationTask $task,
        Agent $agent,
        CallOutcome $outcome,
        ?string $notes = null,
        ?Carbon $callbackAt = null,
        ?User $actor = null,
    ): ConfirmationAttempt {
        return DB::transaction(function () use ($task, $agent, $outcome, $notes, $callbackAt, $actor): ConfirmationAttempt {
            $lockedTask = ConfirmationTask::query()->lockForUpdate()->findOrFail($task->id);

            $activeAssignment = ConfirmationAssignment::query()
                ->where('confirmation_task_id', $lockedTask->id)
                ->where('agent_id', $agent->id)
                ->whereNull('released_at')
                ->lockForUpdate()
                ->first();

            if ($activeAssignment === null) {
                throw new InvalidArgumentException('This confirmation task is not actively assigned to you.');
            }

            $now = now()->utc();

            $attempt = ConfirmationAttempt::query()->create([
                'organization_id' => $lockedTask->organization_id,
                'confirmation_task_id' => $lockedTask->id,
                'agent_id' => $agent->id,
                'channel' => 'phone',
                'outcome' => $outcome,
                'notes' => $notes,
                'callback_at' => $callbackAt?->utc(),
                'created_at' => $now,
            ]);

            $nextAttemptCount = $lockedTask->attempt_count + 1;
            $order = Order::query()->lockForUpdate()->findOrFail($lockedTask->order_id);

            if ($outcome === CallOutcome::Confirmed) {
                $activeAssignment->update(['released_at' => $now, 'release_reason' => 'completed']);
                $lockedTask->update([
                    'status' => ConfirmationStatus::Confirmed,
                    'attempt_count' => $nextAttemptCount,
                    'last_attempt_at' => $now,
                    'resolved_at' => $now,
                ]);
                $this->markOrderConfirmed->execute($order, $actor);
            } elseif ($outcome === CallOutcome::CustomerCancelled || $outcome === CallOutcome::InvalidOrder) {
                $activeAssignment->update(['released_at' => $now, 'release_reason' => 'completed']);
                $lockedTask->update([
                    'status' => ConfirmationStatus::Rejected,
                    'attempt_count' => $nextAttemptCount,
                    'last_attempt_at' => $now,
                    'resolved_at' => $now,
                ]);
                $order->update(['confirmation_status' => ConfirmationStatus::Rejected]);
                $this->cancelOrder->execute($order, "Confirmation rejected: {$outcome->label()}", $actor);
            } elseif ($outcome === CallOutcome::CallbackRequested) {
                $scheduledTime = $callbackAt !== null ? $callbackAt->utc() : $now->copy()->addHours(2);
                $activeAssignment->update(['released_at' => $now, 'release_reason' => 'completed']);
                $lockedTask->update([
                    'status' => ConfirmationStatus::Scheduled,
                    'attempt_count' => $nextAttemptCount,
                    'last_attempt_at' => $now,
                    'next_eligible_at' => $scheduledTime,
                ]);
                $order->update(['confirmation_status' => ConfirmationStatus::Scheduled]);
                $this->recordTimeline->execute(
                    order: $order,
                    eventType: 'confirmation.callback_scheduled',
                    summary: "Callback scheduled for {$scheduledTime->toDateTimeString()} UTC.",
                    actor: $actor,
                    metadata: ['attempt_id' => $attempt->id, 'notes' => $notes],
                );
            } elseif ($outcome->isRetryableContactFailure()) {
                $activeAssignment->update(['released_at' => $now, 'release_reason' => 'completed']);

                if ($nextAttemptCount >= $lockedTask->max_attempts) {
                    $lockedTask->update([
                        'status' => ConfirmationStatus::Exhausted,
                        'attempt_count' => $nextAttemptCount,
                        'last_attempt_at' => $now,
                        'resolved_at' => $now,
                    ]);
                    $order->update(['confirmation_status' => ConfirmationStatus::Exhausted]);
                    $this->recordTimeline->execute(
                        order: $order,
                        eventType: 'confirmation.exhausted',
                        summary: "Confirmation exhausted after {$nextAttemptCount} attempts ({$outcome->label()}).",
                        actor: $actor,
                        metadata: ['attempt_id' => $attempt->id],
                    );
                } else {
                    // Exponential retry backoff: 30m, 90m, 180m...
                    $delayMinutes = 30 * (2 ** max(0, $nextAttemptCount - 1));
                    $nextEligible = $now->copy()->addMinutes($delayMinutes);
                    $lockedTask->update([
                        'status' => ConfirmationStatus::Scheduled,
                        'attempt_count' => $nextAttemptCount,
                        'last_attempt_at' => $now,
                        'next_eligible_at' => $nextEligible,
                    ]);
                    $order->update(['confirmation_status' => ConfirmationStatus::Scheduled]);
                    $this->recordTimeline->execute(
                        order: $order,
                        eventType: 'confirmation.attempt_failed',
                        summary: "Attempt #{$nextAttemptCount}: {$outcome->label()}. Retry scheduled.",
                        actor: $actor,
                        metadata: ['attempt_id' => $attempt->id, 'outcome' => $outcome->value],
                    );
                }
            } else {
                // Escalated: release assignment and flag in timeline for supervisor attention.
                $activeAssignment->update(['released_at' => $now, 'release_reason' => 'escalated']);
                $lockedTask->update([
                    'status' => ConfirmationStatus::Pending,
                    'attempt_count' => $nextAttemptCount,
                    'last_attempt_at' => $now,
                ]);
                $order->update(['confirmation_status' => ConfirmationStatus::Pending]);
                $this->recordTimeline->execute(
                    order: $order,
                    eventType: 'confirmation.escalated',
                    summary: 'Confirmation escalated to supervisor.',
                    actor: $actor,
                    metadata: ['attempt_id' => $attempt->id, 'notes' => $notes],
                );
            }

            return $attempt;
        });
    }
}
