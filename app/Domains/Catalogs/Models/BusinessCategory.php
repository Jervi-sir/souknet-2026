<?php

declare(strict_types=1);

namespace App\Domains\Catalogs\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $slug
 * @property string $name_en
 * @property string $name_fr
 * @property string $name_ar
 * @property int $sort_order
 * @property bool $is_active
 */
#[Fillable(['slug', 'name_en', 'name_fr', 'name_ar', 'sort_order', 'is_active'])]
class BusinessCategory extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
