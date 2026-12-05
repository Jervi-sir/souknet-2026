<?php

declare(strict_types=1);

namespace App\Domains\Agents\Actions;

use App\Domains\Agents\Enums\AgentAvailability;
use App\Domains\Agents\Models\Agent;
use App\Domains\Confirmation\Models\ConfirmationAssignment;
use App\Domains\Confirmation\Models\ConfirmationTask;
use App\Domains\Orders\Enums\ConfirmationStatus;
use App\Domains\Orders\Models\Order;
use Illuminate\Support\Facades\DB;

/**
 * Updates an agent's live work availability (distinct from is_active, BR-21).
 * Going offline immediately releases untreated assigned confirmation tasks back to the queue.
 */
final class UpdateAgentAvailabilityAction
{
    public function execute(Agent $agent, AgentAvailability $availability): Agent
    {
        return DB::transaction(static function () use ($agent, $availability): Agent {
            $lockedAgent = Agent::query()->lockForUpdate()->findOrFail($agent->id);
            $lockedAgent->update(['availability' => $availability]);

            if ($availability === AgentAvailability::Offline) {
                $activeAssignments = ConfirmationAssignment::query()
                    ->where('agent_id', $lockedAgent->id)
                    ->whereNull('released_at')
                    ->lockForUpdate()
                    ->get();

                foreach ($activeAssignments as $assignment) {
                    $task = ConfirmationTask::query()->lockForUpdate()->find($assignment->confirmation_task_id);

                    $assignment->update([
                        'released_at' => now()->utc(),
                        'release_reason' => 'agent_offline',
                    ]);

                    if ($task !== null && in_array($task->status, [ConfirmationStatus::Assigned, ConfirmationStatus::InProgress], true)) {
                        $task->update([
                            'status' => ConfirmationStatus::Queued,
                            'priority' => $task->priority + 5,
                            'next_eligible_at' => now()->utc(),
                        ]);

                        Order::query()
                            ->whereKey($task->order_id)
                            ->update(['confirmation_status' => ConfirmationStatus::Queued]);
                    }
                }
            }

            return $lockedAgent->refresh();
        });
    }
}
