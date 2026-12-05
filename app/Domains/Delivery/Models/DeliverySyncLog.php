<?php

declare(strict_types=1);

namespace App\Domains\Delivery\Models;

use App\Domains\Organizations\Models\Organization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $organization_id
 * @property int $delivery_account_id
 * @property string $status
 * @property int $shipments_checked
 * @property int $events_ingested
 * @property string|null $error_message
 * @property Carbon $started_at
 * @property Carbon|null $finished_at
 */
#[Fillable([
    'organization_id',
    'delivery_account_id',
    'status',
    'shipments_checked',
    'events_ingested',
    'error_message',
    'started_at',
    'finished_at',
])]
class DeliverySyncLog extends Model
{
    public $timestamps = false;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'shipments_checked' => 'integer',
            'events_ingested' => 'integer',
            'started_at' => 'datetime',
            'finished_at' => 'datetime',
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
     * @return BelongsTo<DeliveryAccount, $this>
     */
    public function deliveryAccount(): BelongsTo
    {
        return $this->belongsTo(DeliveryAccount::class);
    }
}
