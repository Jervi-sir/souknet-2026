<?php

declare(strict_types=1);

namespace App\Domains\Organizations\Models;

use App\Domains\Authorization\Support\RolePermissions;
use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Enums\OrganizationRole;
use App\Models\User;
use Database\Factories\OrganizationMembershipFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $organization_id
 * @property int $user_id
 * @property OrganizationRole $role
 * @property MembershipStatus $status
 * @property list<string>|null $permissions_granted
 * @property list<string>|null $permissions_revoked
 * @property list<int>|null $scoped_store_ids
 * @property list<string>|null $scoped_departments
 * @property int|null $invited_by
 * @property Carbon|null $joined_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'organization_id',
    'user_id',
    'role',
    'status',
    'permissions_granted',
    'permissions_revoked',
    'scoped_store_ids',
    'scoped_departments',
    'invited_by',
    'joined_at',
])]
class OrganizationMembership extends Model
{
    /** @use HasFactory<OrganizationMembershipFactory> */
    use HasFactory;

    protected static function newFactory(): OrganizationMembershipFactory
    {
        return OrganizationMembershipFactory::new();
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'role' => OrganizationRole::class,
            'status' => MembershipStatus::class,
            'permissions_granted' => 'array',
            'permissions_revoked' => 'array',
            'scoped_store_ids' => 'array',
            'scoped_departments' => 'array',
            'joined_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Organization, $this>
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function inviter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'invited_by');
    }

    public function isActive(): bool
    {
        return $this->status === MembershipStatus::Active;
    }

    public function hasPermission(string $permission): bool
    {
        if (! $this->isActive()) {
            return false;
        }

        return RolePermissions::membershipHasPermission($this, $permission);
    }

    public function canAccessStore(int $storeId): bool
    {
        if (! $this->isActive()) {
            return false;
        }

        if ($this->scoped_store_ids === null || $this->scoped_store_ids === []) {
            return true;
        }

        return in_array($storeId, $this->scoped_store_ids, true);
    }
}
