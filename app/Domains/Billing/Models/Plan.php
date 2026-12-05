<?php

declare(strict_types=1);

namespace App\Domains\Billing\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $code
 * @property string $name
 * @property string|null $description
 * @property int $monthly_price_minor
 * @property int $annual_price_minor
 * @property string $currency_code
 * @property array<string, bool> $features
 * @property array<string, int> $limits
 * @property bool $is_active
 */
#[Fillable([
    'code',
    'name',
    'description',
    'monthly_price_minor',
    'annual_price_minor',
    'currency_code',
    'features',
    'limits',
    'is_active',
])]
class Plan extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'monthly_price_minor' => 'integer',
            'annual_price_minor' => 'integer',
            'features' => 'array',
            'limits' => 'array',
            'is_active' => 'boolean',
        ];
    }

    public function hasFeature(string $feature): bool
    {
        return (bool) ($this->features[$feature] ?? false);
    }
}
