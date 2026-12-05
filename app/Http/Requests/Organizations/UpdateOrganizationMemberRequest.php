<?php

declare(strict_types=1);

namespace App\Http\Requests\Organizations;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Enums\OrganizationRole;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateOrganizationMemberRequest extends FormRequest
{
    public function authorize(): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null && ($this->user()?->can('manageMembers', $organization) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $assignableValues = array_map(
            static fn (OrganizationRole $role): string => $role->value,
            OrganizationRole::assignableRoles(),
        );

        return [
            'role' => ['required', 'string', Rule::in($assignableValues)],
            'status' => ['sometimes', 'string', Rule::in([MembershipStatus::Active->value, MembershipStatus::Suspended->value])],
        ];
    }
}
