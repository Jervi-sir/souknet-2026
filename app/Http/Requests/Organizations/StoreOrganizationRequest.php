<?php

declare(strict_types=1);

namespace App\Http\Requests\Organizations;

use App\Http\Middleware\HandleLocale;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreOrganizationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'slug' => ['nullable', 'string', 'alpha_dash:ascii', 'min:2', 'max:80', 'unique:organizations,slug'],
            'default_currency_code' => ['sometimes', 'string', 'size:3', 'in:DZD'],
            'default_locale' => ['sometimes', 'string', Rule::in(HandleLocale::SUPPORTED_LOCALES)],
        ];
    }
}
