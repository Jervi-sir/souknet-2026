<?php

declare(strict_types=1);

namespace App\Domains\Orders\Models;

use App\Domains\Organizations\Models\Organization;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Append-only operational timeline entry for an Order.
 *
 * @property int $id
 * @property int $organization_id
 * @property int $order_id
 * @property int|null $actor_id
 * @property string $event_type
 * @property string $summary
 * @property array<string, mixed> $metadata
 * @property Carbon $created_at
 */
#[Fillable([
    'organization_id',
    'order_id',
    'actor_id',
    'event_type',
    'summary',
    'metadata',
    'created_at',
])]
class OrderTimelineEvent extends Model
{
    public $timestamps = false;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'metadata' => 'array',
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
     * @return BelongsTo<Order, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }
}
