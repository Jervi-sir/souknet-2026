<?php

declare(strict_types=1);

namespace App\Domains\Confirmation\Models;

use App\Domains\Agents\Models\Agent;
use App\Domains\Confirmation\Enums\CallOutcome;
use App\Domains\Organizations\Models\Organization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Append-only, immutable record of a single confirmation contact attempt (BR-18).
 *
 * @property int $id
 * @property int $organization_id
 * @property int $confirmation_task_id
 * @property int $agent_id
 * @property string $channel
 * @property CallOutcome $outcome
 * @property string|null $notes
 * @property Carbon|null $callback_at
 * @property Carbon $created_at
 */
#[Fillable([
    'organization_id',
    'confirmation_task_id',
    'agent_id',
    'channel',
    'outcome',
    'notes',
    'callback_at',
    'created_at',
])]
class ConfirmationAttempt extends Model
{
    public $timestamps = false;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'outcome' => CallOutcome::class,
            'callback_at' => 'datetime',
            'created_at' => 'datetime',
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
}
