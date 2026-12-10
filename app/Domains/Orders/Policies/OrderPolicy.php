<?php

declare(strict_types=1);

namespace App\Domains\Orders\Policies;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Orders\Enums\DeliveryStatus;
use App\Domains\Orders\Enums\FulfillmentStatus;
use App\Domains\Orders\Models\Order;
use App\Models\User;

class OrderPolicy
{
    public function viewAny(User $user): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null && $user->hasOrganizationPermission($organization, 'orders.view');
    }

    public function view(User $user, Order $order): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null
            && $order->organization_id === $organization->id
            && $user->hasOrganizationPermission($organization, 'orders.view');
    }

    public function create(User $user): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null && $user->hasOrganizationPermission($organization, 'orders.create');
    }

    public function cancel(User $user, Order $order): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null
            && $order->organization_id === $organization->id
            && ! $order->status->isTerminal()
            && $order->delivery_status !== DeliveryStatus::Delivered
            && $user->hasOrganizationPermission($organization, 'orders.cancel');
    }

    public function update(User $user, Order $order): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null
            && $order->organization_id === $organization->id
            && ! $order->status->isTerminal()
            && $order->fulfillment_status !== FulfillmentStatus::Fulfilled
            && $user->hasOrganizationPermission($organization, 'orders.update');
    }

    public function fulfill(User $user, Order $order): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null
            && $order->organization_id === $organization->id
            && (
                $user->hasOrganizationPermission($organization, 'fulfillment.prepare')
                || $user->hasOrganizationPermission($organization, 'fulfillment.dispatch')
            );
    }
}
