<?php

declare(strict_types=1);

namespace App\Domains\Confirmation\Policies;

use App\Domains\Agents\Models\Agent;
use App\Domains\Confirmation\Models\ConfirmationAssignment;
use App\Domains\Confirmation\Models\ConfirmationTask;
use App\Models\User;

class ConfirmationTaskPolicy
{
    /**
     * Enforces shared-agent data minimization (security-and-tenancy.md):
     * An agent can only view or process a task actively assigned to them.
     */
    public function process(User $user, ConfirmationTask $task): bool
    {
        $agentIds = Agent::query()
            ->where('user_id', $user->id)
            ->where('is_active', true)
            ->pluck('id');

        if ($agentIds->isEmpty()) {
            return false;
        }

        return ConfirmationAssignment::query()
            ->where('confirmation_task_id', $task->id)
            ->whereIn('agent_id', $agentIds)
            ->whereNull('released_at')
            ->exists();
    }
}
