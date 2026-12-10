<?php

namespace App\Http\Middleware;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Enums\OrganizationStatus;
use App\Domains\Organizations\Models\OrganizationMembership;
use App\Domains\Stores\Models\Store;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $locale = app()->getLocale();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'isLocal' => app()->isLocal(),
            'locale' => $locale,
            'dir' => in_array($locale, HandleLocale::RTL_LOCALES, true) ? 'rtl' : 'ltr',
            'auth' => [
                'user' => $user,
                'isPlatformStaff' => $user !== null && $user->isPlatformStaff(),
                'isConfirmationAgent' => $user !== null && $user->isConfirmationAgent(),
                'isFollowupAgent' => $user !== null && $user->isFollowupAgent(),
                'isCustomerOnly' => $user !== null && $user->isCustomerOnly(),
            ],
            'tenancy' => static function () use ($request): array {
                $user = $request->user();
                $tenantContext = app(TenantContext::class);

                $organizations = [];
                if ($user !== null) {
                    $organizations = OrganizationMembership::query()
                        ->with('organization:id,ulid,name,slug,status,default_currency_code,default_locale')
                        ->where('user_id', $user->id)
                        ->where('status', MembershipStatus::Active)
                        ->whereHas('organization', static fn ($query) => $query->where('status', OrganizationStatus::Active))
                        ->orderBy('id')
                        ->get()
                        ->map(static fn (OrganizationMembership $membership): array => [
                            'ulid' => $membership->organization->ulid ?? '',
                            'name' => $membership->organization->name ?? '',
                            'slug' => $membership->organization->slug ?? '',
                            'role' => $membership->role->value,
                            'role_label' => $membership->role->label(),
                        ])
                        ->all();
                }

                $currentOrganization = $tenantContext->organization();
                $currentMembership = $tenantContext->membership();
                $currentStore = $tenantContext->store();

                $stores = [];
                if ($currentOrganization !== null) {
                    $stores = Store::query()
                        ->where('organization_id', $currentOrganization->id)
                        ->orderBy('id')
                        ->get(['ulid', 'name', 'subdomain', 'is_published'])
                        ->map(static fn (Store $store): array => [
                            'ulid' => $store->ulid,
                            'name' => $store->name,
                            'subdomain' => $store->subdomain,
                            'is_published' => $store->is_published,
                        ])
                        ->all();
                }

                return [
                    'currentOrganization' => $currentOrganization !== null ? [
                        'ulid' => $currentOrganization->ulid,
                        'name' => $currentOrganization->name,
                        'slug' => $currentOrganization->slug,
                        'default_currency_code' => $currentOrganization->default_currency_code,
                        'default_locale' => $currentOrganization->default_locale,
                        'role' => $currentMembership?->role->value,
                        'role_label' => $currentMembership?->role->label(),
                    ] : null,
                    'organizations' => $organizations,
                    'currentStore' => $currentStore !== null ? [
                        'ulid' => $currentStore->ulid,
                        'name' => $currentStore->name,
                        'subdomain' => $currentStore->subdomain,
                        'is_published' => $currentStore->is_published,
                    ] : null,
                    'stores' => $stores,
                ];
            },
            'notifications' => static function () use ($request): array {
                $user = $request->user();
                if ($user === null) {
                    return ['unread_count' => 0, 'items' => []];
                }

                $unreadCount = $user->unreadNotifications()->count();
                $items = $user->notifications()
                    ->latest()
                    ->limit(8)
                    ->get()
                    ->map(static function (DatabaseNotification $n): array {
                        /** @var array<string, mixed> $data */
                        $data = $n->data;

                        return [
                            'id' => $n->id,
                            'category' => is_string($data['category'] ?? null) ? $data['category'] : 'info',
                            'title' => is_string($data['title'] ?? null) ? $data['title'] : 'Notification',
                            'message' => is_string($data['message'] ?? null) ? $data['message'] : '',
                            'action_url' => is_string($data['action_url'] ?? null) ? $data['action_url'] : null,
                            'read_at' => $n->read_at?->toIso8601String(),
                            'created_at' => $n->created_at?->diffForHumans(),
                        ];
                    })
                    ->all();

                return [
                    'unread_count' => $unreadCount,
                    'items' => $items,
                ];
            },
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
