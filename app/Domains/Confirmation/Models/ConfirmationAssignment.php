<?php

declare(strict_types=1);

namespace App\Domains\Confirmation\Models;

use App\Domains\Agents\Models\Agent;
use App\Domains\Organizations\Models\Organization;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $organization_id
 * @property int $confirmation_task_id
 * @property int $agent_id
 * @property int|null $assigned_by
 * @property Carbon $assigned_at
 * @property Carbon $expires_at
 * @property Carbon|null $released_at
 * @property string|null $release_reason
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'organization_id',
    'confirmation_task_id',
    'agent_id',
    'assigned_by',
    'assigned_at',
    'expires_at',
    'released_at',
    'release_reason',
])]
class ConfirmationAssignment extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'assigned_at' => 'datetime',
            'expires_at' => 'datetime',
            'released_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Organization, $this>
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * @return BelongsTo<ConfirmationTask, $this>
     */
    public function task(): BelongsTo
    {
        return $this->belongsTo(ConfirmationTask::class, 'confirmation_task_id');
    }

    /**
     * @return BelongsTo<Agent, $this>
     */
    public function agent(): BelongsTo
    {
        return $this->belongsTo(Agent::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function assigner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_by');
    }
}
