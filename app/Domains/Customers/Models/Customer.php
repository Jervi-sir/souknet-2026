<?php

declare(strict_types=1);

namespace App\Domains\Customers\Models;

use App\Domains\Catalogs\Models\Commune;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Customers\Support\AlgerianPhoneNormalizer;
use App\Domains\Orders\Models\Order;
use App\Domains\Organizations\Models\Organization;
use Database\Factories\CustomerFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property string $ulid
 * @property int $organization_id
 * @property string $full_name
 * @property string $phone
 * @property string $normalized_phone
 * @property string|null $email
 * @property int|null $wilaya_id
 * @property int|null $commune_id
 * @property string|null $address_line
 * @property string|null $notes
 * @property list<string> $tags
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'ulid',
    'organization_id',
    'full_name',
    'phone',
    'normalized_phone',
    'email',
    'wilaya_id',
    'commune_id',
    'address_line',
    'notes',
    'tags',
])]
class Customer extends Model
{
    /** @use HasFactory<CustomerFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::saving(static function (self $customer): void {
            if (empty($customer->ulid)) {
                $customer->ulid = (string) Str::ulid();
            }

            if ($customer->phone !== '') {
                $customer->normalized_phone = AlgerianPhoneNormalizer::normalize($customer->phone);
            }
        });
    }

    protected static function newFactory(): CustomerFactory
    {
        return CustomerFactory::new();
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'tags' => 'array',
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
     * @return HasMany<Order, $this>
     */
    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }
}
