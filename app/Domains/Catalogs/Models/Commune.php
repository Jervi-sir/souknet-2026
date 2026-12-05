<?php

declare(strict_types=1);

namespace App\Domains\Catalogs\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $wilaya_id
 * @property string|null $code
 * @property string $name_en
 * @property string $name_fr
 * @property string $name_ar
 * @property bool $is_active
 */
#[Fillable(['wilaya_id', 'code', 'name_en', 'name_fr', 'name_ar', 'is_active'])]
class Commune extends Model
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
     * @return BelongsTo<Wilaya, $this>
     */
    public function wilaya(): BelongsTo
    {
        return $this->belongsTo(Wilaya::class);
    }
}
