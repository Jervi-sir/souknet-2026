<?php

declare(strict_types=1);

namespace App\Domains\Delivery\Models;

use App\Domains\Delivery\Enums\ShipmentStatus;
use App\Domains\Organizations\Models\Organization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Deduplicated carrier tracking event (BR-25).
 *
 * @property int $id
 * @property int $organization_id
 * @property int $shipment_id
 * @property string $provider_event_hash
 * @property string|null $provider_event_id
 * @property string $raw_status
 * @property ShipmentStatus $normalized_status
 * @property string|null $description
 * @property string|null $location
 * @property Carbon|null $provider_occurred_at
 * @property Carbon $received_at
 * @property array<string, mixed>|null $raw_payload
 */
#[Fillable([
    'organization_id',
    'shipment_id',
    'provider_event_hash',
    'provider_event_id',
    'raw_status',
    'normalized_status',
    'description',
    'location',
    'provider_occurred_at',
    'received_at',
    'raw_payload',
])]
class ShipmentTrackingEvent extends Model
{
    public $timestamps = false;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'normalized_status' => ShipmentStatus::class,
            'provider_occurred_at' => 'datetime',
            'received_at' => 'datetime',
            'raw_payload' => 'array',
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
     * @return BelongsTo<Shipment, $this>
     */
    public function shipment(): BelongsTo
    {
        return $this->belongsTo(Shipment::class);
    }
}
