<?php

declare(strict_types=1);

namespace App\Domains\Platform\Models;

use App\Domains\Platform\Enums\PlatformRole;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $user_id
 * @property PlatformRole $role
 * @property int|null $granted_by
 */
#[Fillable(['user_id', 'role', 'granted_by'])]
class PlatformRoleAssignment extends Model
{
    protected $table = 'platform_roles';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'role' => PlatformRole::class,
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
