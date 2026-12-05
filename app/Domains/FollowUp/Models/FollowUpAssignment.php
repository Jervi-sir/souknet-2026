<?php

declare(strict_types=1);

namespace App\Domains\FollowUp\Models;

use App\Domains\Agents\Models\Agent;
use App\Domains\Organizations\Models\Organization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $organization_id
 * @property int $followup_case_id
 * @property int $agent_id
 * @property Carbon $assigned_at
 * @property Carbon $expires_at
 * @property Carbon|null $released_at
 * @property string|null $release_reason
 */
#[Fillable([
    'organization_id',
    'followup_case_id',
    'agent_id',
    'assigned_at',
    'expires_at',
    'released_at',
    'release_reason',
])]
class FollowUpAssignment extends Model
{
    protected $table = 'followup_assignments';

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
