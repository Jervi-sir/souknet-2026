<?php

declare(strict_types=1);

namespace App\Domains\Finance\Models;

use App\Domains\Delivery\Models\DeliveryAccount;
use App\Domains\Finance\Enums\RemittanceStatus;
use App\Domains\Organizations\Models\Organization;
use App\Models\User;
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
 * @property int $delivery_account_id
 * @property string $reference
 * @property int $expected_gross_minor
 * @property int $carrier_fees_minor
 * @property int $expected_net_minor
 * @property int $received_minor
 * @property int $discrepancy_minor
 * @property string $currency_code
 * @property RemittanceStatus $status
 * @property string|null $notes
 * @property int|null $reconciled_by
 * @property Carbon $reconciled_at
 */
#[Fillable([
    'ulid',
    'organization_id',
    'delivery_account_id',
    'reference',
    'expected_gross_minor',
    'carrier_fees_minor',
    'expected_net_minor',
    'received_minor',
    'discrepancy_minor',
    'currency_code',
    'status',
    'notes',
    'reconciled_by',
    'reconciled_at',
])]
class CarrierRemittance extends Model
{
    protected static function booted(): void
    {
        static::creating(static function (self $remittance): void {
            if (empty($remittance->ulid)) {
                $remittance->ulid = (string) Str::ulid();
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'expected_gross_minor' => 'integer',
            'carrier_fees_minor' => 'integer',
            'expected_net_minor' => 'integer',
            'received_minor' => 'integer',
            'discrepancy_minor' => 'integer',
            'status' => RemittanceStatus::class,
            'reconciled_at' => 'datetime',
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

    /**
     * @return BelongsTo<User, $this>
     */
    public function reconciler(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reconciled_by');
    }

    /**
     * @return HasMany<CodLedgerEntry, $this>
     */
    public function ledgerEntries(): HasMany
    {
        return $this->hasMany(CodLedgerEntry::class);
    }
}
