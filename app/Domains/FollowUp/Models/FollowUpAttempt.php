<?php

declare(strict_types=1);

namespace App\Domains\FollowUp\Models;

use App\Domains\Agents\Models\Agent;
use App\Domains\FollowUp\Enums\FollowUpOutcome;
use App\Domains\FollowUp\Enums\FollowUpTarget;
use App\Domains\Organizations\Models\Organization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Append-only follow-up contact attempt targeting customer or carrier (BR-18).
 *
 * @property int $id
 * @property int $organization_id
 * @property int $followup_case_id
 * @property int $agent_id
 * @property FollowUpTarget $target
 * @property FollowUpOutcome $outcome
 * @property string|null $notes
 * @property Carbon|null $callback_at
 * @property Carbon $created_at
 */
#[Fillable([
    'organization_id',
    'followup_case_id',
    'agent_id',
    'target',
    'outcome',
    'notes',
    'callback_at',
    'created_at',
])]
class FollowUpAttempt extends Model
{
    protected $table = 'followup_attempts';

    public $timestamps = false;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'target' => FollowUpTarget::class,
            'outcome' => FollowUpOutcome::class,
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
     * @return BelongsTo<FollowUpCase, $this>
     */
    public function followUpCase(): BelongsTo
    {
        return $this->belongsTo(FollowUpCase::class, 'followup_case_id');
    }

    /**
     * @return BelongsTo<Agent, $this>
     */
    public function agent(): BelongsTo
    {
        return $this->belongsTo(Agent::class);
    }
}
