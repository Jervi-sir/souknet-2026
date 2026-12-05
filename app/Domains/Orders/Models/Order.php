<?php

declare(strict_types=1);

namespace App\Domains\Orders\Models;

use App\Domains\Catalogs\Models\Commune;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Customers\Models\Customer;
use App\Domains\Orders\Enums\ConfirmationStatus;
use App\Domains\Orders\Enums\DeliveryStatus;
use App\Domains\Orders\Enums\FulfillmentStatus;
use App\Domains\Orders\Enums\OrderSource;
use App\Domains\Orders\Enums\OrderStatus;
use App\Domains\Orders\Enums\PaymentStatus;
use App\Domains\Organizations\Models\Organization;
use App\Domains\Stores\Models\Store;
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
 * @property int|null $store_id
 * @property int|null $customer_id
 * @property string $reference
 * @property OrderSource $source
 * @property string|null $external_reference
 * @property OrderStatus $status
 * @property ConfirmationStatus $confirmation_status
 * @property FulfillmentStatus $fulfillment_status
 * @property DeliveryStatus $delivery_status
 * @property string $payment_method
 * @property PaymentStatus $payment_status
 * @property string $customer_name
 * @property string $customer_phone
 * @property string|null $customer_email
 * @property int|null $wilaya_id
 * @property string|null $wilaya_name
 * @property int|null $commune_id
 * @property string|null $commune_name
 * @property string|null $delivery_address
 * @property int $subtotal_minor
 * @property int $discount_minor
 * @property int $delivery_fee_minor
 * @property int $total_minor
 * @property string $currency_code
 * @property string|null $notes
 * @property array<string, mixed> $metadata
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'ulid',
    'organization_id',
    'store_id',
    'customer_id',
    'reference',
    'source',
    'external_reference',
    'status',
    'confirmation_status',
    'fulfillment_status',
    'delivery_status',
    'payment_method',
    'payment_status',
    'customer_name',
    'customer_phone',
    'customer_email',
    'wilaya_id',
    'wilaya_name',
    'commune_id',
    'commune_name',
    'delivery_address',
    'subtotal_minor',
    'discount_minor',
    'delivery_fee_minor',
    'total_minor',
    'currency_code',
    'notes',
    'metadata',
])]
class Order extends Model
{
    protected static function booted(): void
    {
        static::creating(static function (self $order): void {
            if (empty($order->ulid)) {
                $order->ulid = (string) Str::ulid();
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'source' => OrderSource::class,
            'status' => OrderStatus::class,
            'confirmation_status' => ConfirmationStatus::class,
            'fulfillment_status' => FulfillmentStatus::class,
            'delivery_status' => DeliveryStatus::class,
            'payment_status' => PaymentStatus::class,
            'subtotal_minor' => 'integer',
            'discount_minor' => 'integer',
            'delivery_fee_minor' => 'integer',
            'total_minor' => 'integer',
            'metadata' => 'array',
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
     * @return BelongsTo<Customer, $this>
     */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /**
     * @return BelongsTo<Wilaya, $this>
     */
    public function wilaya(): BelongsTo
    {
        return $this->belongsTo(Wilaya::class);
    }

    /**
     * @return BelongsTo<Commune, $this>
     */
    public function commune(): BelongsTo
    {
        return $this->belongsTo(Commune::class);
    }

    /**
     * @return HasMany<OrderItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /**
     * @return HasMany<OrderTimelineEvent, $this>
     */
    public function timelineEvents(): HasMany
    {
        return $this->hasMany(OrderTimelineEvent::class)->orderByDesc('created_at')->orderByDesc('id');
    }
}
