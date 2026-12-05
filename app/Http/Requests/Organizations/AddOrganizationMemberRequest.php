<?php

declare(strict_types=1);

namespace App\Http\Requests\Organizations;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Organizations\Enums\OrganizationRole;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AddOrganizationMemberRequest extends FormRequest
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
            'email' => ['required', 'email', 'exists:users,email'],
            'role' => ['required', 'string', Rule::in($assignableValues)],
        ];
    }
}
