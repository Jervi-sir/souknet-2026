<?php

declare(strict_types=1);

use App\Http\Controllers\Admin\PlatformAdminController;
use App\Http\Controllers\Agent\AgentAuthController;
use App\Http\Controllers\Agent\ConfirmationWorkspaceController;
use App\Http\Controllers\Agent\FollowUpWorkspaceController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Auth\RegisteredUserController;
use App\Http\Controllers\Customer\CustomerAuthController;
use App\Http\Controllers\Customer\CustomerDashboardController;
use App\Http\Controllers\Dashboard\BillingController;
use App\Http\Controllers\Dashboard\BusinessProfileController;
use App\Http\Controllers\Dashboard\ConfirmationDashboardController;
use App\Http\Controllers\Dashboard\CustomerController;
use App\Http\Controllers\Dashboard\DashboardController;
use App\Http\Controllers\Dashboard\DeliveryController;
use App\Http\Controllers\Dashboard\FinanceController;
use App\Http\Controllers\Dashboard\FollowUpDashboardController;
use App\Http\Controllers\Dashboard\GettingStartedController;
use App\Http\Controllers\Dashboard\IntegrationController;
use App\Http\Controllers\Dashboard\InventoryController;
use App\Http\Controllers\Dashboard\LandingPageController as DashboardLandingPageController;
use App\Http\Controllers\Dashboard\NotificationController;
use App\Http\Controllers\Dashboard\OrderController;
use App\Http\Controllers\Dashboard\ProductController;
use App\Http\Controllers\Dashboard\StoreController;
use App\Http\Controllers\Dashboard\StoreDirectoryController;
use App\Http\Controllers\Dashboard\StorefrontBuilderController;
use App\Http\Controllers\LocaleController;
use App\Http\Controllers\Organizations\OrganizationController;
use App\Http\Controllers\Organizations\OrganizationMemberController;
use App\Http\Controllers\Public\BusinessDirectoryController;
use App\Http\Controllers\Public\HomeController;
use App\Http\Controllers\Public\LandingPageController as PublicLandingPageController;
use App\Http\Controllers\Public\MarketplaceController;
use App\Http\Controllers\Public\PresentationController;
use App\Http\Controllers\Public\StorefrontController;
use Illuminate\Support\Facades\Route;

Route::get('/', [HomeController::class, 'index'])->name('home');
Route::get('/presentation', [PresentationController::class, 'index'])->name('presentation');

// Custom Authentication & Registration (auto-verified email)
Route::middleware('guest')->group(function (): void {
    Route::get('login', [AuthenticatedSessionController::class, 'create'])->name('login');
    Route::post('login', [AuthenticatedSessionController::class, 'store'])->name('login.store');
    Route::get('register', [RegisteredUserController::class, 'create'])->name('register');
    Route::post('register', [RegisteredUserController::class, 'store'])->name('register.store');

    Route::get('agent/auth', [AgentAuthController::class, 'create'])->name('agent.auth');
    Route::post('agent/auth/login', [AgentAuthController::class, 'login'])
        ->middleware('throttle:login')
        ->name('agent.auth.login');
    Route::post('agent/auth/register', [AgentAuthController::class, 'register'])->name('agent.auth.register');

    Route::get('customer/auth', [CustomerAuthController::class, 'create'])->name('customer.auth');
    Route::post('customer/auth/login', [CustomerAuthController::class, 'login'])
        ->middleware('throttle:login')
        ->name('customer.auth.login');
    Route::post('customer/auth/register', [CustomerAuthController::class, 'register'])->name('customer.auth.register');
});
Route::post('logout', [AuthenticatedSessionController::class, 'destroy'])->middleware('auth')->name('logout');

Route::middleware('guest')->group(function (): void {
    Route::get('login', [AuthenticatedSessionController::class, 'create'])->name('login');
    Route::post('login', [AuthenticatedSessionController::class, 'store'])
        ->middleware('throttle:login')
        ->name('login.store');

    Route::get('register', [RegisteredUserController::class, 'create'])->name('register');
    Route::post('register', [RegisteredUserController::class, 'store'])->name('register.store');

    Route::get('agent/auth', [AgentAuthController::class, 'create'])->name('agent.auth');
    Route::post('agent/auth/login', [AgentAuthController::class, 'login'])
        ->middleware('throttle:login')
        ->name('agent.auth.login');
    Route::post('agent/auth/register', [AgentAuthController::class, 'register'])->name('agent.auth.register');

    Route::get('customer/auth', [CustomerAuthController::class, 'create'])->name('customer.auth');
    Route::post('customer/auth/login', [CustomerAuthController::class, 'login'])
        ->middleware('throttle:login')
        ->name('customer.auth.login');
    Route::post('customer/auth/register', [CustomerAuthController::class, 'register'])->name('customer.auth.register');
});

Route::post('logout', [AuthenticatedSessionController::class, 'destroy'])
    ->middleware('auth')
    ->name('logout');

Route::post('locale', [LocaleController::class, 'update'])->name('locale.update');

// Public Business Directory
Route::get('directory', [BusinessDirectoryController::class, 'index'])->name('directory.index');
Route::get('directory/{businessProfile:slug}', [BusinessDirectoryController::class, 'show'])->name('directory.show');

// Public Marketplace
Route::get('marketplace', [MarketplaceController::class, 'index'])->name('marketplace.index');
Route::get('marketplace/{product:ulid}', [MarketplaceController::class, 'show'])->name('marketplace.show');
Route::post('marketplace/{product:ulid}/checkout', [MarketplaceController::class, 'checkout'])->middleware('throttle:20,1')->name('marketplace.checkout');

// Public Campaign Landing Pages
Route::get('lp/{landingPage:slug}', [PublicLandingPageController::class, 'show'])->name('landing-pages.show');
Route::post('lp/{landingPage:slug}/checkout', [PublicLandingPageController::class, 'checkout'])->middleware('throttle:20,1')->name('landing-pages.checkout');

// Standalone Public Order Tracking (Marketplace & Landing Page Orders)
Route::get('orders/track/{order:ulid}', [MarketplaceController::class, 'trackOrder'])->middleware('throttle:60,1')->name('public.orders.track');

// Public Storefronts & COD Checkout
Route::prefix('s/{subdomain}')->name('storefront.')->group(function (): void {
    Route::get('/', [StorefrontController::class, 'home'])->name('home');
    Route::get('products/{productSlug}', [StorefrontController::class, 'product'])->name('product');
    Route::post('checkout', [StorefrontController::class, 'checkout'])->middleware('throttle:20,1')->name('checkout');
    Route::get('orders/{order:ulid}', [StorefrontController::class, 'trackOrder'])->middleware('throttle:60,1')->name('orders.track');
});

Route::middleware(['auth', 'verified', 'tenant:optional'])->group(function (): void {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('dashboard/getting-started', [GettingStartedController::class, 'index'])->name('dashboard.getting-started');

    Route::post('notifications/read-all', [NotificationController::class, 'markAllRead'])->name('notifications.read-all');
    Route::post('notifications/{notificationId}/read', [NotificationController::class, 'markRead'])->name('notifications.read');

    Route::get('onboarding', [OrganizationController::class, 'onboarding'])->name('organizations.onboarding');
    Route::post('organizations', [OrganizationController::class, 'store'])->name('organizations.store');
    Route::post('organizations/switch', [OrganizationController::class, 'switch'])->name('organizations.switch');
});

Route::middleware(['auth', 'verified', 'tenant:required'])->prefix('dashboard/organization')->name('organizations.')->group(function (): void {
    Route::get('settings', [OrganizationController::class, 'edit'])->name('settings.edit');
    Route::patch('settings', [OrganizationController::class, 'update'])->name('settings.update');

    Route::get('members', [OrganizationMemberController::class, 'index'])->name('members.index');
    Route::post('members', [OrganizationMemberController::class, 'store'])->name('members.store');
    Route::patch('members/{membership}', [OrganizationMemberController::class, 'update'])->name('members.update');
    Route::delete('members/{membership}', [OrganizationMemberController::class, 'destroy'])->name('members.destroy');
});

Route::middleware(['auth', 'verified', 'tenant:required'])->prefix('dashboard')->name('dashboard.')->group(function (): void {
    Route::get('stores', [StoreController::class, 'index'])->name('stores.index');
    Route::get('stores/create', [StoreController::class, 'create'])->name('stores.create');
    Route::post('stores', [StoreController::class, 'store'])->name('stores.store');
    Route::post('stores/switch', [StoreController::class, 'switch'])->name('stores.switch');
    Route::get('stores/{store}/settings', [StoreController::class, 'settings'])->name('stores.settings');
    Route::get('stores/{store}/directory', [StoreDirectoryController::class, 'edit'])->name('stores.directory.edit');
    Route::put('stores/{store}/directory', [StoreDirectoryController::class, 'upsert'])->name('stores.directory.upsert');
    Route::patch('stores/{store}', [StoreController::class, 'update'])->name('stores.update');
    Route::delete('stores/{store}', [StoreController::class, 'destroy'])->name('stores.destroy');
    Route::patch('stores/{store}/toggle-status', [StoreController::class, 'toggleStatus'])->name('stores.toggle-status');
    Route::patch('stores/{store}/toggle-publish', [StoreController::class, 'togglePublish'])->name('stores.toggle-publish');

    Route::get('storefront-builder', [StorefrontBuilderController::class, 'index'])->name('storefront-builder.index');
    Route::post('storefront-builder', [StorefrontBuilderController::class, 'store'])->name('storefront-builder.store');
    Route::get('storefront-builder/{design}/edit', [StorefrontBuilderController::class, 'edit'])->name('storefront-builder.edit');
    Route::put('storefront-builder/{design}', [StorefrontBuilderController::class, 'update'])->name('storefront-builder.update');
    Route::patch('storefront-builder/{design}/activate', [StorefrontBuilderController::class, 'activate'])->name('storefront-builder.activate');

    Route::get('business-profile', [BusinessProfileController::class, 'edit'])->name('business-profile.edit');
    Route::put('business-profile', [BusinessProfileController::class, 'upsert'])->name('business-profile.upsert');

    Route::get('products', [ProductController::class, 'index'])->name('products.index');
    Route::get('products/create', [ProductController::class, 'create'])->name('products.create');
    Route::post('products', [ProductController::class, 'store'])->name('products.store');
    Route::get('products/{product}/edit', [ProductController::class, 'edit'])->name('products.edit');
    Route::patch('products/{product}', [ProductController::class, 'update'])->name('products.update');
    Route::patch('products/{product}/toggle-marketplace', [ProductController::class, 'toggleMarketplace'])->name('products.toggle-marketplace');

    Route::get('landing-pages', [DashboardLandingPageController::class, 'index'])->name('landing-pages.index');
    Route::post('landing-pages', [DashboardLandingPageController::class, 'store'])->name('landing-pages.store');
    Route::patch('landing-pages/{landingPage}/toggle-publish', [DashboardLandingPageController::class, 'togglePublish'])->name('landing-pages.toggle-publish');

    Route::get('customers', [CustomerController::class, 'index'])->name('customers.index');
    Route::post('customers', [CustomerController::class, 'store'])->name('customers.store');

    Route::get('inventory', [InventoryController::class, 'index'])->name('inventory.index');
    Route::post('inventory/{inventoryItem}/adjust', [InventoryController::class, 'adjust'])->name('inventory.adjust');
    Route::post('inventory/{inventoryItem}/inspect-return', [InventoryController::class, 'inspectReturn'])->name('inventory.inspect-return');

    Route::get('orders', [OrderController::class, 'index'])->name('orders.index');
    Route::get('orders/create', [OrderController::class, 'create'])->name('orders.create');
    Route::post('orders', [OrderController::class, 'store'])->name('orders.store');
    Route::get('orders/{order}', [OrderController::class, 'show'])->name('orders.show');
    Route::patch('orders/{order}', [OrderController::class, 'update'])->name('orders.update');
    Route::patch('orders/{order}/fulfillment', [OrderController::class, 'updateFulfillment'])->name('orders.fulfillment');
    Route::post('orders/{order}/cancel', [OrderController::class, 'cancel'])->name('orders.cancel');

    Route::get('confirmation', [ConfirmationDashboardController::class, 'index'])->name('confirmation.index');
    Route::patch('confirmation/settings', [ConfirmationDashboardController::class, 'updateSettings'])->name('confirmation.settings');
    Route::post('confirmation/agents', [ConfirmationDashboardController::class, 'enrollAgent'])->name('confirmation.agents.enroll');
    Route::post('confirmation/dispatch', [ConfirmationDashboardController::class, 'dispatchQueue'])->name('confirmation.dispatch');

    Route::get('delivery', [DeliveryController::class, 'index'])->name('delivery.index');
    Route::post('delivery/accounts', [DeliveryController::class, 'storeAccount'])->name('delivery.accounts.store');
    Route::post('delivery/shipments', [DeliveryController::class, 'createShipment'])->name('delivery.shipments.store');
    Route::post('delivery/accounts/{account}/sync', [DeliveryController::class, 'syncAccount'])->name('delivery.accounts.sync');

    Route::get('followup', [FollowUpDashboardController::class, 'index'])->name('followup.index');
    Route::patch('followup/settings', [FollowUpDashboardController::class, 'updateSettings'])->name('followup.settings');
    Route::post('followup/agents', [FollowUpDashboardController::class, 'enrollAgent'])->name('followup.agents.enroll');
    Route::post('followup/dispatch', [FollowUpDashboardController::class, 'dispatchQueue'])->name('followup.dispatch');

    Route::get('finance', [FinanceController::class, 'index'])->name('finance.index');
    Route::post('finance/remittances', [FinanceController::class, 'reconcile'])->name('finance.remittances.store');

    Route::get('billing', [BillingController::class, 'index'])->name('billing.index');
    Route::post('billing/subscribe', [BillingController::class, 'subscribe'])->name('billing.subscribe');

    Route::get('integrations', [IntegrationController::class, 'index'])->name('integrations.index');
    Route::post('integrations', [IntegrationController::class, 'store'])->name('integrations.store');
    Route::patch('integrations/{integration}/toggle', [IntegrationController::class, 'toggle'])->name('integrations.toggle');
    Route::post('integrations/{integration}/regenerate-secret', [IntegrationController::class, 'regenerateSecret'])->name('integrations.regenerate-secret');
    Route::post('integrations/{integration}/sync', [IntegrationController::class, 'sync'])->name('integrations.sync');
    Route::post('integrations/{integration}/test-import', [IntegrationController::class, 'testImport'])->name('integrations.test-import');
    Route::delete('integrations/{integration}', [IntegrationController::class, 'destroy'])->name('integrations.destroy');
});

Route::middleware(['auth', 'verified'])->prefix('agent')->name('agent.')->group(function (): void {
    Route::get('confirmation', [ConfirmationWorkspaceController::class, 'index'])->name('confirmation.workspace');
    Route::get('confirmation/confirmed', [ConfirmationWorkspaceController::class, 'confirmed'])->name('confirmation.confirmed');
    Route::get('confirmation/history', [ConfirmationWorkspaceController::class, 'history'])->name('confirmation.history');
    Route::post('confirmation/demo-assign', [ConfirmationWorkspaceController::class, 'demoAssign'])->name('confirmation.demo-assign');
    Route::patch('availability', [ConfirmationWorkspaceController::class, 'updateAvailability'])->name('availability.update');
    Route::post('confirmation/{task}/start', [ConfirmationWorkspaceController::class, 'startTask'])->name('confirmation.start');
    Route::patch('confirmation/{task}/items', [ConfirmationWorkspaceController::class, 'updateOrderItems'])->name('confirmation.items.update');
    Route::patch('confirmation/{task}/delivery', [ConfirmationWorkspaceController::class, 'updateDeliveryDetails'])->name('confirmation.delivery.update');
    Route::post('confirmation/{task}/attempts', [ConfirmationWorkspaceController::class, 'recordAttempt'])->name('confirmation.attempts.store');

    Route::get('followup', [FollowUpWorkspaceController::class, 'index'])->name('followup.workspace');
    Route::get('followup/resolved', [FollowUpWorkspaceController::class, 'resolved'])->name('followup.resolved');
    Route::post('followup/demo-assign', [FollowUpWorkspaceController::class, 'demoAssign'])->name('followup.demo-assign');
    Route::post('followup/{followUpCase}/attempts', [FollowUpWorkspaceController::class, 'recordAttempt'])->name('followup.attempts.store');
});

Route::middleware(['auth', 'verified'])->prefix('customer')->name('customer.')->group(function (): void {
    Route::get('dashboard', [CustomerDashboardController::class, 'index'])->name('dashboard');
    Route::patch('profile', [CustomerDashboardController::class, 'updateProfile'])->name('profile.update');
});

Route::middleware(['auth', 'verified'])->prefix('admin')->name('admin.')->group(function (): void {
    Route::get('/', [PlatformAdminController::class, 'overview'])
        ->middleware('platform:platform.view_overview')
        ->name('overview');
    Route::patch('organizations/{organization}/toggle-status', [PlatformAdminController::class, 'toggleOrganizationStatus'])
        ->middleware('platform:platform.manage_organizations')
        ->name('organizations.toggle-status');

    Route::get('businesses', [PlatformAdminController::class, 'businesses'])
        ->middleware('platform:platform.moderate_businesses')
        ->name('businesses.index');
    Route::patch('businesses/{businessProfile}/verification', [PlatformAdminController::class, 'updateBusinessVerification'])
        ->middleware('platform:platform.moderate_businesses')
        ->name('businesses.verification');

    Route::get('shared-agents', [PlatformAdminController::class, 'sharedAgents'])
        ->middleware('platform:platform.manage_shared_agents')
        ->name('shared-agents.index');
    Route::post('shared-agents', [PlatformAdminController::class, 'storeSharedAgent'])
        ->middleware('platform:platform.manage_shared_agents')
        ->name('shared-agents.store');
    Route::patch('shared-agents/{agent}/toggle-active', [PlatformAdminController::class, 'toggleSharedAgentActive'])
        ->middleware('platform:platform.manage_shared_agents')
        ->name('shared-agents.toggle-active');
    Route::post('shared-agents/dispatch', [PlatformAdminController::class, 'dispatchSharedQueues'])
        ->middleware('platform:platform.manage_shared_agents')
        ->name('shared-agents.dispatch');

    Route::get('audit-logs', [PlatformAdminController::class, 'auditLogs'])
        ->middleware('platform:platform.view_audit_logs')
        ->name('audit-logs.index');
});

require __DIR__.'/settings.php';
