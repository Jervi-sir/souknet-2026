<?php

declare(strict_types=1);

namespace App\Domains\Agents\Models;

use App\Domains\Agents\Enums\AgentAvailability;
use App\Domains\Agents\Enums\AgentScope;
use App\Domains\Agents\Enums\OperationalDepartment;
use App\Domains\Confirmation\Models\ConfirmationAssignment;
use App\Domains\Organizations\Models\Organization;
use App\Models\User;
use Database\Factories\AgentFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * Operational agent profile (merchant-employed or Souknet shared pool).
 * Availability is intentionally separate from account/profile active state (BR-21).
 *
 * @property int $id
 * @property string $ulid
 * @property int $user_id
 * @property int|null $organization_id
 * @property AgentScope $scope
 * @property list<string> $departments
 * @property list<int>|null $scoped_store_ids
 * @property bool $is_active
 * @property AgentAvailability $availability
 * @property int $max_active_assignments
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'ulid',
    'user_id',
    'organization_id',
    'scope',
    'departments',
    'scoped_store_ids',
    'is_active',
    'availability',
    'max_active_assignments',
])]
class Agent extends Model
{
    /** @use HasFactory<AgentFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::creating(static function (self $agent): void {
            if (empty($agent->ulid)) {
                $agent->ulid = (string) Str::ulid();
            }
        });
    }

    protected static function newFactory(): AgentFactory
    {
        return AgentFactory::new();
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'scope' => AgentScope::class,
            'departments' => 'array',
            'scoped_store_ids' => 'array',
            'is_active' => 'boolean',
            'availability' => AgentAvailability::class,
            'max_active_assignments' => 'integer',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'ulid';
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Organization, $this>
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * @return HasMany<ConfirmationAssignment, $this>
     */
    public function confirmationAssignments(): HasMany
    {
        return $this->hasMany(ConfirmationAssignment::class);
    }

    public function belongsToDepartment(OperationalDepartment $department): bool
    {
        return in_array($department->value, $this->departments, true);
    }

    public function isEligibleForAssignment(OperationalDepartment $department): bool
    {
        return $this->is_active
            && $this->availability === AgentAvailability::Available
            && $this->belongsToDepartment($department);
    }

    /**
     * Normalized integer list of restricted store IDs (empty means org-wide / unrestricted).
     *
     * @return list<int>
     */
    public function scopedStoreIds(): array
    {
        if ($this->scope !== AgentScope::Organization || ! is_array($this->scoped_store_ids) || $this->scoped_store_ids === []) {
            return [];
        }

        return array_values(array_unique(array_map(static fn (mixed $id): int => (int) $id, $this->scoped_store_ids)));
    }

    public function canHandleStore(?int $storeId): bool
    {
        $scoped = $this->scopedStoreIds();
        if ($scoped === []) {
            return true;
        }

        return $storeId !== null && in_array($storeId, $scoped, true);
    }
}
