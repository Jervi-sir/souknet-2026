<?php

declare(strict_types=1);

namespace App\Domains\Catalogs\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $code
 * @property string $name_en
 * @property string $name_fr
 * @property string $name_ar
 * @property string $symbol
 * @property int $minor_units
 * @property bool $is_active
 */
#[Fillable(['code', 'name_en', 'name_fr', 'name_ar', 'symbol', 'minor_units', 'is_active'])]
class Currency extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'minor_units' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
