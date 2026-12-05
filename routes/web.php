<?php

declare(strict_types=1);

use App\Http\Controllers\Admin\PlatformAdminController;
use App\Http\Controllers\Agent\ConfirmationWorkspaceController;
use App\Http\Controllers\Agent\FollowUpWorkspaceController;
use App\Http\Controllers\Dashboard\BillingController;
use App\Http\Controllers\Dashboard\BusinessProfileController;
use App\Http\Controllers\Dashboard\ConfirmationDashboardController;
use App\Http\Controllers\Dashboard\CustomerController;
use App\Http\Controllers\Dashboard\DashboardController;
use App\Http\Controllers\Dashboard\DeliveryController;
use App\Http\Controllers\Dashboard\FinanceController;
use App\Http\Controllers\Dashboard\FollowUpDashboardController;
use App\Http\Controllers\Dashboard\InventoryController;
use App\Http\Controllers\Dashboard\LandingPageController as DashboardLandingPageController;
use App\Http\Controllers\Dashboard\NotificationController;
use App\Http\Controllers\Dashboard\OrderController;
use App\Http\Controllers\Dashboard\ProductController;
use App\Http\Controllers\Dashboard\StoreController;
use App\Http\Controllers\LocaleController;
use App\Http\Controllers\Organizations\OrganizationController;
use App\Http\Controllers\Organizations\OrganizationMemberController;
use App\Http\Controllers\Public\BusinessDirectoryController;
use App\Http\Controllers\Public\HomeController;
use App\Http\Controllers\Public\LandingPageController as PublicLandingPageController;
use App\Http\Controllers\Public\MarketplaceController;
use App\Http\Controllers\Public\StorefrontController;
use Illuminate\Support\Facades\Route;

Route::get('/', [HomeController::class, 'index'])->name('home');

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
    Route::post('stores', [StoreController::class, 'store'])->name('stores.store');
    Route::patch('stores/{store}/toggle-status', [StoreController::class, 'toggleStatus'])->name('stores.toggle-status');
    Route::patch('stores/{store}/toggle-publish', [StoreController::class, 'togglePublish'])->name('stores.toggle-publish');

    Route::get('business-profile', [BusinessProfileController::class, 'edit'])->name('business-profile.edit');
    Route::put('business-profile', [BusinessProfileController::class, 'upsert'])->name('business-profile.upsert');

    Route::get('products', [ProductController::class, 'index'])->name('products.index');
    Route::post('products', [ProductController::class, 'store'])->name('products.store');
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
});

Route::middleware(['auth', 'verified'])->prefix('agent')->name('agent.')->group(function (): void {
    Route::get('confirmation', [ConfirmationWorkspaceController::class, 'index'])->name('confirmation.workspace');
    Route::patch('availability', [ConfirmationWorkspaceController::class, 'updateAvailability'])->name('availability.update');
    Route::post('confirmation/{task}/start', [ConfirmationWorkspaceController::class, 'startTask'])->name('confirmation.start');
    Route::post('confirmation/{task}/attempts', [ConfirmationWorkspaceController::class, 'recordAttempt'])->name('confirmation.attempts.store');

    Route::get('followup', [FollowUpWorkspaceController::class, 'index'])->name('followup.workspace');
    Route::post('followup/{followUpCase}/attempts', [FollowUpWorkspaceController::class, 'recordAttempt'])->name('followup.attempts.store');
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
