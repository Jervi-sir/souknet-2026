<?php

declare(strict_types=1);

namespace App\Domains\Confirmation\Actions;

use App\Domains\Confirmation\Models\ConfirmationAssignment;
use App\Domains\Confirmation\Models\ConfirmationTask;
use App\Domains\Orders\Actions\RecordOrderTimelineEventAction;
use App\Domains\Orders\Enums\ConfirmationStatus;
use App\Domains\Orders\Models\Order;
use Illuminate\Support\Facades\DB;

/**
 * Releases untreated confirmation assignments past their expiration timestamp
 * and requeues tasks with boosted priority.
 */
final class ExpireStaleAssignmentsAction
{
    public function __construct(
        private readonly RecordOrderTimelineEventAction $recordTimeline,
    ) {}

    public function execute(): int
    {
        $now = now()->utc();
        $expiredCount = 0;

        DB::transaction(function () use ($now, &$expiredCount): void {
            $staleAssignments = ConfirmationAssignment::query()
                ->whereNull('released_at')
                ->where('expires_at', '<=', $now)
                ->lock('FOR UPDATE SKIP LOCKED')
                ->get();

            foreach ($staleAssignments as $assignment) {
                $assignment->update([
                    'released_at' => $now,
                    'release_reason' => 'expired',
                ]);

                $task = ConfirmationTask::query()->lockForUpdate()->find($assignment->confirmation_task_id);
                if ($task === null || ! in_array($task->status, [ConfirmationStatus::Assigned, ConfirmationStatus::InProgress], true)) {
                    continue;
                }

                $task->update([
                    'status' => ConfirmationStatus::Queued,
                    'priority' => $task->priority + 10,
                    'next_eligible_at' => $now,
                ]);

                $order = Order::query()->find($task->order_id);
                if ($order !== null) {
                    $order->update(['confirmation_status' => ConfirmationStatus::Queued]);
                    $this->recordTimeline->execute(
                        order: $order,
                        eventType: 'confirmation.assignment_expired',
                        summary: 'Confirmation assignment expired; order requeued with boosted priority.',
                        metadata: ['assignment_id' => $assignment->id],
                    );
                }

                $expiredCount++;
            }
        });

        return $expiredCount;
    }
}
