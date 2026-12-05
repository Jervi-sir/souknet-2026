<?php

declare(strict_types=1);

namespace App\Domains\Confirmation\Models;

use App\Domains\Confirmation\Enums\ConfirmationPoolType;
use App\Domains\Orders\Enums\ConfirmationStatus;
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
 * @property int $id
 * @property string $ulid
 * @property int $organization_id
 * @property int $order_id
 * @property ConfirmationPoolType $pool_type
 * @property ConfirmationStatus $status
 * @property int $priority
 * @property int $attempt_count
 * @property int $max_attempts
 * @property Carbon $next_eligible_at
 * @property Carbon|null $last_attempt_at
 * @property Carbon|null $resolved_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'ulid',
    'organization_id',
    'order_id',
    'pool_type',
    'status',
    'priority',
    'attempt_count',
    'max_attempts',
    'next_eligible_at',
    'last_attempt_at',
    'resolved_at',
])]
class ConfirmationTask extends Model
{
    protected static function booted(): void
    {
        static::creating(static function (self $task): void {
            if (empty($task->ulid)) {
                $task->ulid = (string) Str::ulid();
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
            'status' => ConfirmationStatus::class,
            'priority' => 'integer',
            'attempt_count' => 'integer',
            'max_attempts' => 'integer',
            'next_eligible_at' => 'datetime',
            'last_attempt_at' => 'datetime',
            'resolved_at' => 'datetime',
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
     * @return HasMany<ConfirmationAssignment, $this>
     */
    public function assignments(): HasMany
    {
        return $this->hasMany(ConfirmationAssignment::class);
    }

    /**
     * @return HasOne<ConfirmationAssignment, $this>
     */
    public function activeAssignment(): HasOne
    {
        return $this->hasOne(ConfirmationAssignment::class)->whereNull('released_at');
    }

    /**
     * @return HasMany<ConfirmationAttempt, $this>
     */
    public function attempts(): HasMany
    {
        return $this->hasMany(ConfirmationAttempt::class)->orderByDesc('created_at')->orderByDesc('id');
    }
}
