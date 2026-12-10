<?php

declare(strict_types=1);

namespace App\Domains\Stores\Models;

use App\Domains\Organizations\Models\Organization;
use App\Domains\Products\Models\ProductVariant;
use App\Domains\Stores\Enums\IntegrationPlatform;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * External store connector / webhook integration scoped to an Organization & Store.
 *
 * @property int $id
 * @property string $ulid
 * @property int $organization_id
 * @property int $store_id
 * @property IntegrationPlatform $platform
 * @property string $name
 * @property string|null $external_store_url
 * @property string $webhook_secret
 * @property string|null $api_key
 * @property string|null $api_secret
 * @property int|null $default_product_variant_id
 * @property bool $is_active
 * @property bool $auto_enqueue_confirmation
 * @property int $orders_imported_count
 * @property Carbon|null $last_synced_at
 * @property string|null $last_error
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'ulid',
    'organization_id',
    'store_id',
    'platform',
    'name',
    'external_store_url',
    'webhook_secret',
    'api_key',
    'api_secret',
    'default_product_variant_id',
    'is_active',
    'auto_enqueue_confirmation',
    'orders_imported_count',
    'last_synced_at',
    'last_error',
])]
class StoreIntegration extends Model
{
    protected static function booted(): void
    {
        static::creating(static function (self $integration): void {
            if (empty($integration->ulid)) {
                $integration->ulid = (string) Str::ulid();
            }
            if (empty($integration->webhook_secret)) {
                $integration->webhook_secret = 'sk_wh_'.Str::random(32);
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'platform' => IntegrationPlatform::class,
            'webhook_secret' => 'encrypted',
            'api_key' => 'encrypted',
            'api_secret' => 'encrypted',
            'is_active' => 'boolean',
            'auto_enqueue_confirmation' => 'boolean',
            'orders_imported_count' => 'integer',
            'last_synced_at' => 'datetime',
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
     * @return BelongsTo<Store, $this>
     */
    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    /**
     * @return BelongsTo<ProductVariant, $this>
     */
    public function defaultVariant(): BelongsTo
    {
        return $this->belongsTo(ProductVariant::class, 'default_product_variant_id');
    }
}
