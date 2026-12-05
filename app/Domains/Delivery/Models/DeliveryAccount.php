<?php

declare(strict_types=1);

namespace App\Domains\Delivery\Models;

use App\Domains\Organizations\Models\Organization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * Organization-owned carrier connection with encrypted credentials (never serialized).
 *
 * @property int $id
 * @property string $ulid
 * @property int $organization_id
 * @property int $delivery_company_id
 * @property string $label
 * @property array<string, string> $credentials
 * @property bool $is_active
 * @property bool $credentials_valid
 * @property int $sync_interval_minutes
 * @property Carbon|null $last_synced_at
 * @property Carbon|null $next_sync_at
 * @property Carbon|null $sync_lock_until
 * @property int $consecutive_failures
 * @property string|null $last_error
 * @property array<string, mixed> $settings
 */
#[Fillable([
    'ulid',
    'organization_id',
    'delivery_company_id',
    'label',
    'credentials',
    'is_active',
    'credentials_valid',
    'sync_interval_minutes',
    'last_synced_at',
    'next_sync_at',
    'sync_lock_until',
    'consecutive_failures',
    'last_error',
    'settings',
])]
#[Hidden(['credentials'])]
class DeliveryAccount extends Model
{
    protected static function booted(): void
    {
        static::creating(static function (self $account): void {
            if (empty($account->ulid)) {
                $account->ulid = (string) Str::ulid();
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'credentials' => 'encrypted:array',
            'is_active' => 'boolean',
            'credentials_valid' => 'boolean',
            'sync_interval_minutes' => 'integer',
            'last_synced_at' => 'datetime',
            'next_sync_at' => 'datetime',
            'sync_lock_until' => 'datetime',
            'consecutive_failures' => 'integer',
            'settings' => 'array',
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
     * @return BelongsTo<DeliveryCompany, $this>
     */
    public function company(): BelongsTo
    {
        return $this->belongsTo(DeliveryCompany::class, 'delivery_company_id');
    }

    /**
     * @return HasMany<Shipment, $this>
     */
    public function shipments(): HasMany
    {
        return $this->hasMany(Shipment::class);
    }

    /**
     * @return HasMany<DeliverySyncLog, $this>
     */
    public function syncLogs(): HasMany
    {
        return $this->hasMany(DeliverySyncLog::class);
    }
}
