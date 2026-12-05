<?php

declare(strict_types=1);

namespace App\Domains\Delivery\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $code
 * @property string $name
 * @property string $driver_key
 * @property string $base_url
 * @property list<string> $capabilities
 * @property bool $is_active
 */
#[Fillable(['code', 'name', 'driver_key', 'base_url', 'capabilities', 'is_active'])]
class DeliveryCompany extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'capabilities' => 'array',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return HasMany<DeliveryAccount, $this>
     */
    public function accounts(): HasMany
    {
        return $this->hasMany(DeliveryAccount::class);
    }
}
