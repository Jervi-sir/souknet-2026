<?php

declare(strict_types=1);

namespace App\Domains\Delivery\Models;

use App\Domains\Delivery\Enums\CodSettlementStatus;
use App\Domains\Delivery\Enums\DeliveryMethod;
use App\Domains\Delivery\Enums\ShipmentStatus;
use App\Domains\Orders\Models\Order;
use App\Domains\Organizations\Models\Organization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property string $ulid
 * @property int $organization_id
 * @property int $order_id
 * @property int $delivery_account_id
 * @property string $idempotency_key
 * @property string|null $provider_reference
 * @property string|null $tracking_number
 * @property DeliveryMethod $delivery_method
 * @property ShipmentStatus $status
 * @property string|null $raw_provider_status
 * @property int $cod_amount_minor
 * @property int $delivery_fee_minor
 * @property string $currency_code
 * @property CodSettlementStatus $cod_settlement_status
 * @property Carbon|null $submitted_at
 * @property Carbon|null $delivered_at
 * @property Carbon|null $last_synced_at
 * @property string|null $last_error
 * @property array<string, mixed>|null $provider_payload
 */
#[Fillable([
    'ulid',
    'organization_id',
    'order_id',
    'delivery_account_id',
    'idempotency_key',
    'provider_reference',
    'tracking_number',
    'delivery_method',
    'status',
    'raw_provider_status',
    'cod_amount_minor',
    'delivery_fee_minor',
    'currency_code',
    'cod_settlement_status',
    'submitted_at',
    'delivered_at',
    'last_synced_at',
    'last_error',
    'provider_payload',
])]
class Shipment extends Model
{
    protected static function booted(): void
    {
        static::creating(static function (self $shipment): void {
            if (empty($shipment->ulid)) {
                $shipment->ulid = (string) Str::ulid();
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'delivery_method' => DeliveryMethod::class,
            'status' => ShipmentStatus::class,
            'cod_amount_minor' => 'integer',
            'delivery_fee_minor' => 'integer',
            'cod_settlement_status' => CodSettlementStatus::class,
            'submitted_at' => 'datetime',
            'delivered_at' => 'datetime',
            'last_synced_at' => 'datetime',
            'provider_payload' => 'array',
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
     * @return BelongsTo<DeliveryAccount, $this>
     */
    public function deliveryAccount(): BelongsTo
    {
        return $this->belongsTo(DeliveryAccount::class);
    }

    /**
     * @return HasMany<ShipmentTrackingEvent, $this>
     */
    public function trackingEvents(): HasMany
    {
        return $this->hasMany(ShipmentTrackingEvent::class)->orderByDesc('received_at')->orderByDesc('id');
    }
}
