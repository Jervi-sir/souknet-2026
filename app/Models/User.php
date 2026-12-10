<?php

namespace App\Models;

use App\Domains\Agents\Enums\OperationalDepartment;
use App\Domains\Agents\Models\Agent;
use App\Domains\Customers\Support\AlgerianPhoneNormalizer;
use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Enums\OrganizationRole;
use App\Domains\Organizations\Models\Organization;
use App\Domains\Organizations\Models\OrganizationMembership;
use App\Domains\Platform\Models\PlatformRoleAssignment;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property string|null $phone
 * @property string|null $normalized_phone
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'phone', 'normalized_phone', 'password', 'email_verified_at'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    protected static function booted(): void
    {
        static::saving(static function (self $user): void {
            if ($user->phone !== null && trim($user->phone) !== '') {
                $user->normalized_phone = AlgerianPhoneNormalizer::normalize($user->phone);
            } else {
                $user->normalized_phone = null;
            }
        });
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }

    /**
     * @return HasMany<OrganizationMembership, $this>
     */
    public function memberships(): HasMany
    {
        return $this->hasMany(OrganizationMembership::class);
    }

    /**
     * @return BelongsToMany<Organization, $this>
     */
    public function organizations(): BelongsToMany
    {
        return $this->belongsToMany(Organization::class, 'organization_memberships')
            ->withPivot(['role', 'status', 'joined_at'])
            ->withTimestamps();
    }

    public function activeMembershipFor(Organization $organization): ?OrganizationMembership
    {
        return $this->memberships()
            ->where('organization_id', $organization->id)
            ->where('status', MembershipStatus::Active)
            ->first();
    }

    public function hasOrganizationPermission(Organization $organization, string $permission): bool
    {
        if (! $organization->isActive()) {
            return false;
        }

        $membership = $this->activeMembershipFor($organization);

        return $membership !== null && $membership->hasPermission($permission);
    }

    /**
     * @return HasMany<PlatformRoleAssignment, $this>
     */
    public function platformRoles(): HasMany
    {
        return $this->hasMany(PlatformRoleAssignment::class);
    }

    public function isPlatformStaff(): bool
    {
        return $this->platformRoles()->exists();
    }

    public function hasPlatformPermission(string $permission): bool
    {
        $roles = $this->platformRoles()->get();

        foreach ($roles as $assignment) {
            $perms = $assignment->role->permissions();
            if (in_array('*', $perms, true) || in_array($permission, $perms, true)) {
                return true;
            }
        }

        return false;
    }

    /**
     * @return HasMany<Agent, $this>
     */
    public function agentProfiles(): HasMany
    {
        return $this->hasMany(Agent::class);
    }

    public function isConfirmationAgent(): bool
    {
        return $this->agentProfiles()
            ->where('is_active', true)
            ->get()
            ->contains(static fn (Agent $agent): bool => $agent->belongsToDepartment(OperationalDepartment::Confirmation));
    }

    public function isFollowupAgent(): bool
    {
        return $this->agentProfiles()
            ->where('is_active', true)
            ->get()
            ->contains(static fn (Agent $agent): bool => $agent->belongsToDepartment(OperationalDepartment::Followup));
    }

    public function isDedicatedConfirmationAgent(): bool
    {
        if (! $this->isConfirmationAgent() || $this->isPlatformStaff()) {
            return false;
        }

        $managementRoles = [
            OrganizationRole::Owner,
            OrganizationRole::Admin,
            OrganizationRole::StoreManager,
        ];

        $hasManagementRole = $this->memberships()
            ->where('status', MembershipStatus::Active)
            ->whereIn('role', $managementRoles)
            ->exists();

        return ! $hasManagementRole;
    }

    public function isCustomerOnly(): bool
    {
        if ($this->normalized_phone === null || $this->normalized_phone === '') {
            return false;
        }

        if ($this->isPlatformStaff()) {
            return false;
        }

        if ($this->agentProfiles()->where('is_active', true)->exists()) {
            return false;
        }

        return ! $this->memberships()
            ->where('status', MembershipStatus::Active)
            ->exists();
    }
}
