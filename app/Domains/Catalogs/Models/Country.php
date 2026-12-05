<?php

declare(strict_types=1);

namespace App\Domains\Catalogs\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $iso2
 * @property string $iso3
 * @property string $name_en
 * @property string $name_fr
 * @property string $name_ar
 * @property string $phone_code
 * @property bool $is_active
 */
#[Fillable(['iso2', 'iso3', 'name_en', 'name_fr', 'name_ar', 'phone_code', 'is_active'])]
class Country extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return HasMany<Wilaya, $this>
     */
    public function wilayas(): HasMany
    {
        return $this->hasMany(Wilaya::class);
    }
}
