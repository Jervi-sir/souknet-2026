<?php

declare(strict_types=1);

namespace App\Domains\FollowUp\Models;

use App\Domains\Confirmation\Enums\ConfirmationPoolType;
use App\Domains\Delivery\Models\Shipment;
use App\Domains\FollowUp\Enums\FollowUpCaseStatus;
use App\Domains\FollowUp\Enums\FollowUpReason;
use App\Domains\Orders\Models\Order;
use App\Domains\Organizations\Models\Organization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * Independent follow-up ticket for operational/delivery exceptions (BR-22).
 *
 * @property int $id
 * @property string $ulid
 * @property int $organization_id
 * @property int $order_id
 * @property int|null $shipment_id
 * @property ConfirmationPoolType $pool_type
 * @property FollowUpReason $reason
 * @property FollowUpCaseStatus $status
 * @property int $priority
 * @property int $attempt_count
 * @property Carbon $next_eligible_at
 * @property string|null $resolution_summary
 * @property Carbon|null $resolved_at
 * @property Carbon|null $closed_at
 */
#[Fillable([
    'ulid',
    'organization_id',
    'order_id',
    'shipment_id',
    'pool_type',
    'reason',
    'status',
    'priority',
    'attempt_count',
    'next_eligible_at',
    'resolution_summary',
    'resolved_at',
    'closed_at',
])]
class FollowUpCase extends Model
{
    protected $table = 'followup_cases';

    protected static function booted(): void
    {
        static::creating(static function (self $case): void {
            if (empty($case->ulid)) {
                $case->ulid = (string) Str::ulid();
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'pool_type' => ConfirmationPoolType::class,
            'reason' => FollowUpReason::class,
            'status' => FollowUpCaseStatus::class,
            'priority' => 'integer',
            'attempt_count' => 'integer',
            'next_eligible_at' => 'datetime',
            'resolved_at' => 'datetime',
            'closed_at' => 'datetime',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'ulid';
    }

    /**
     * @return BelongsTo<Organization, $this>
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * @return BelongsTo<Order, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /**
     * @return BelongsTo<Shipment, $this>
     */
    public function shipment(): BelongsTo
    {
        return $this->belongsTo(Shipment::class);
    }

    /**
     * @return HasOne<FollowUpAssignment, $this>
     */
    public function activeAssignment(): HasOne
    {
        return $this->hasOne(FollowUpAssignment::class, 'followup_case_id')->whereNull('released_at');
    }

    /**
     * @return HasMany<FollowUpAttempt, $this>
     */
    public function attempts(): HasMany
    {
        return $this->hasMany(FollowUpAttempt::class, 'followup_case_id')->orderByDesc('created_at')->orderByDesc('id');
    }
}
