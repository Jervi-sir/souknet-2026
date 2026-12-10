<?php

declare(strict_types=1);

namespace App\Http\Controllers\Organizations;

use App\Domains\Authorization\Support\AuditLogger;
use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Enums\OrganizationStatus;
use App\Domains\Organizations\Models\Organization;
use App\Domains\Organizations\Models\OrganizationMembership;
use App\Http\Controllers\Controller;
use App\Http\Requests\Organizations\StoreOrganizationRequest;
use App\Http\Requests\Organizations\SwitchOrganizationRequest;
use App\Http\Requests\Organizations\UpdateOrganizationRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class OrganizationController extends Controller
{
    public function onboarding(): Response
    {
        return Inertia::render('organizations/onboarding');
    }

    public function store(
        StoreOrganizationRequest $request,
        CreateOrganizationAction $createOrganization,
    ): RedirectResponse {
        $user = $request->user();
        abort_if($user === null, 401);

        /** @var array{name: string, slug?: string|null, default_currency_code?: string, default_locale?: string} $validated */
        $validated = $request->validated();

        $organization = $createOrganization->execute($user, $validated);

        $request->session()->put(TenantContext::SESSION_KEY, $organization->id);
        $request->session()->forget(TenantContext::STORE_SESSION_KEY);

        if ($request->input('redirect_to') === 'getting_started') {
            return redirect()
                ->route('dashboard.getting-started')
                ->with('status', 'Organization created. Now launch your first store!');
        }

        return redirect()
            ->route('dashboard')
            ->with('status', 'Organization created.');
    }

    public function switch(SwitchOrganizationRequest $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);

        /** @var string $ulid */
        $ulid = $request->validated('organization_ulid');

        $organization = Organization::query()
            ->where('ulid', $ulid)
            ->where('status', OrganizationStatus::Active)
            ->first();

        abort_if($organization === null, 404);

        $hasActiveMembership = OrganizationMembership::query()
            ->where('organization_id', $organization->id)
            ->where('user_id', $user->id)
            ->where('status', MembershipStatus::Active)
            ->exists();

        abort_unless($hasActiveMembership, 403);

        $request->session()->put(TenantContext::SESSION_KEY, $organization->id);
        $request->session()->forget(TenantContext::STORE_SESSION_KEY);

        return redirect()
            ->route('dashboard')
            ->with('status', "Switched to {$organization->name}.");
    }

    public function edit(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('view', $organization);

        return Inertia::render('dashboard/organizations/settings', [
            'organization' => [
                'ulid' => $organization->ulid,
                'name' => $organization->name,
                'slug' => $organization->slug,
                'default_currency_code' => $organization->default_currency_code,
                'default_locale' => $organization->default_locale,
                'timezone' => $organization->timezone,
                'status' => $organization->status->value,
                'logo_url' => $organization->logoUrl(),
            ],
            'canUpdate' => Gate::allows('update', $organization),
        ]);
    }

    public function update(
        UpdateOrganizationRequest $request,
        TenantContext $tenantContext,
        AuditLogger $auditLogger,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('update', $organization);

        /** @var array{name: string, slug: string, default_locale: string, timezone: string, remove_logo?: bool} $validated */
        $validated = $request->validated();

        $settings = $organization->settings;
        $currentLogoPath = is_string($settings['logo_path'] ?? null) ? $settings['logo_path'] : null;
        $logoFile = $request->file('logo');

        if ($logoFile instanceof UploadedFile) {
            $newPath = $logoFile->store("organizations/{$organization->id}", 'public');
            if ($newPath !== false) {
                if ($currentLogoPath !== null && $currentLogoPath !== '') {
                    Storage::disk('public')->delete($currentLogoPath);
                }
                $settings['logo_path'] = $newPath;
            }
        } elseif (($validated['remove_logo'] ?? false) === true) {
            if ($currentLogoPath !== null && $currentLogoPath !== '') {
                Storage::disk('public')->delete($currentLogoPath);
            }
            unset($settings['logo_path']);
        }

        $organization->update([
            'name' => $validated['name'],
            'slug' => $validated['slug'],
            'default_locale' => $validated['default_locale'],
            'timezone' => $validated['timezone'],
            'settings' => $settings,
        ]);

        $auditLogger->record(
            action: 'organization.updated',
            actor: $request->user(),
            organization: $organization,
            auditable: $organization,
            metadata: ['fields' => array_keys($validated)],
            request: $request,
        );

        return back()->with('status', 'Organization settings updated.');
    }
}
