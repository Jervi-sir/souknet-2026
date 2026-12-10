<?php

declare(strict_types=1);

namespace App\Http\Requests\Organizations;

use App\Domains\Authorization\Support\TenantContext;
use App\Http\Middleware\HandleLocale;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateOrganizationRequest extends FormRequest
{
    public function authorize(): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null && ($this->user()?->can('update', $organization) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $organizationId = app(TenantContext::class)->organizationId();

        return [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'slug' => [
                'required',
                'string',
                'alpha_dash:ascii',
                'min:2',
                'max:80',
                Rule::unique('organizations', 'slug')->ignore($organizationId),
            ],
            'default_locale' => ['required', 'string', Rule::in(HandleLocale::SUPPORTED_LOCALES)],
            'timezone' => ['required', 'string', 'timezone:all'],
            'logo' => ['nullable', 'image', 'max:2048'],
            'remove_logo' => ['sometimes', 'boolean'],
        ];
    }
}
