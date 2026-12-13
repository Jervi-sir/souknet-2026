<?php

namespace App\Providers;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Businesses\Models\BusinessProfile;
use App\Domains\Businesses\Policies\BusinessProfilePolicy;
use App\Domains\Confirmation\Listeners\CreateConfirmationTaskOnOrderCreated;
use App\Domains\Confirmation\Models\ConfirmationTask;
use App\Domains\Confirmation\Policies\ConfirmationTaskPolicy;
use App\Domains\Customers\Models\Customer;
use App\Domains\Customers\Policies\CustomerPolicy;
use App\Domains\Delivery\Events\ShipmentStatusChanged;
use App\Domains\Delivery\Models\DeliveryAccount;
use App\Domains\Delivery\Policies\DeliveryPolicy;
use App\Domains\Finance\Listeners\RecordCodHeldOnShipmentDelivered;
use App\Domains\FollowUp\Listeners\OpenFollowUpCaseOnShipmentException;
use App\Domains\FollowUp\Models\FollowUpCase;
use App\Domains\FollowUp\Policies\FollowUpCasePolicy;
use App\Domains\Inventory\Models\InventoryItem;
use App\Domains\Inventory\Policies\InventoryPolicy;
use App\Domains\Notifications\Listeners\NotifyManagersOnOrderCreated;
use App\Domains\Notifications\Listeners\NotifyManagersOnShipmentException;
use App\Domains\Orders\Events\OrderCreated;
use App\Domains\Orders\Models\Order;
use App\Domains\Orders\Policies\OrderPolicy;
use App\Domains\Organizations\Models\Organization;
use App\Domains\Organizations\Policies\OrganizationPolicy;
use App\Domains\Products\Models\Product;
use App\Domains\Products\Policies\ProductPolicy;
use App\Domains\Stores\Models\LandingPage;
use App\Domains\Stores\Models\Store;
use App\Domains\Stores\Policies\LandingPagePolicy;
use App\Domains\Stores\Policies\StorePolicy;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->scoped(TenantContext::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if (! app()->runningUnitTests()) {
            URL::forceScheme('https');
        }

        $this->configureDefaults();

        Gate::policy(Organization::class, OrganizationPolicy::class);
        Gate::policy(Store::class, StorePolicy::class);
        Gate::policy(LandingPage::class, LandingPagePolicy::class);
        Gate::policy(Product::class, ProductPolicy::class);
        Gate::policy(Customer::class, CustomerPolicy::class);
        Gate::policy(InventoryItem::class, InventoryPolicy::class);
        Gate::policy(Order::class, OrderPolicy::class);
        Gate::policy(ConfirmationTask::class, ConfirmationTaskPolicy::class);
        Gate::policy(DeliveryAccount::class, DeliveryPolicy::class);
        Gate::policy(FollowUpCase::class, FollowUpCasePolicy::class);
        Gate::policy(BusinessProfile::class, BusinessProfilePolicy::class);

        Event::listen(OrderCreated::class, CreateConfirmationTaskOnOrderCreated::class);
        Event::listen(OrderCreated::class, NotifyManagersOnOrderCreated::class);
        Event::listen(ShipmentStatusChanged::class, OpenFollowUpCaseOnShipmentException::class);
        Event::listen(ShipmentStatusChanged::class, RecordCodHeldOnShipmentDelivered::class);
        Event::listen(ShipmentStatusChanged::class, NotifyManagersOnShipmentException::class);
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
