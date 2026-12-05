<?php

declare(strict_types=1);

namespace App\Domains\Finance\Models;

use App\Domains\Delivery\Models\Shipment;
use App\Domains\Finance\Enums\CodLedgerEntryType;
use App\Domains\Orders\Models\Order;
use App\Domains\Organizations\Models\Organization;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Append-only exact minor-unit COD ledger entry (BR-26, BR-27).
 *
 * @property int $id
 * @property int $organization_id
 * @property int|null $order_id
 * @property int|null $shipment_id
 * @property int|null $carrier_remittance_id
 * @property CodLedgerEntryType $entry_type
 * @property int $amount_minor
 * @property string $currency_code
 * @property string|null $notes
 * @property int|null $actor_id
 * @property Carbon $created_at
 */
#[Fillable([
    'organization_id',
    'order_id',
    'shipment_id',
    'carrier_remittance_id',
    'entry_type',
    'amount_minor',
    'currency_code',
    'notes',
    'actor_id',
    'created_at',
])]
class CodLedgerEntry extends Model
{
    public $timestamps = false;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'entry_type' => CodLedgerEntryType::class,
            'amount_minor' => 'integer',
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
     * @return BelongsTo<Shipment, $this>
     */
    public function shipment(): BelongsTo
    {
        return $this->belongsTo(Shipment::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }
}
