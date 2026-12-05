<?php

declare(strict_types=1);

namespace App\Domains\FollowUp\Policies;

use App\Domains\Agents\Models\Agent;
use App\Domains\FollowUp\Models\FollowUpAssignment;
use App\Domains\FollowUp\Models\FollowUpCase;
use App\Models\User;

class FollowUpCasePolicy
{
    public function process(User $user, FollowUpCase $followUpCase): bool
    {
        $agentIds = Agent::query()
            ->where('user_id', $user->id)
            ->where('is_active', true)
            ->pluck('id');

        if ($agentIds->isEmpty()) {
            return false;
        }

        return FollowUpAssignment::query()
            ->where('followup_case_id', $followUpCase->id)
            ->whereIn('agent_id', $agentIds)
            ->whereNull('released_at')
            ->exists();
    }
}
