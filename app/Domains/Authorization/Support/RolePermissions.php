<?php

declare(strict_types=1);

namespace App\Domains\Authorization\Support;

use App\Domains\Organizations\Enums\OrganizationRole;
use App\Domains\Organizations\Models\OrganizationMembership;

final class RolePermissions
{
    /** @var array<string, list<string>> */
    private const array ROLE_MAP = [
        OrganizationRole::Owner->value => ['*'],
        OrganizationRole::Admin->value => [
            'organizations.view',
            'organizations.update',
            'organizations.manage_members',
            'organizations.manage_roles',
            'organizations.manage_settings',
            'business_profile.view',
            'business_profile.manage',
            'business_profile.publish',
            'stores.view',
            'stores.create',
            'stores.update',
            'stores.delete',
            'stores.manage_domains',
            'stores.manage_theme',
            'products.view',
            'products.create',
            'products.update',
            'products.archive',
            'products.publish_marketplace',
            'categories.manage',
            'collections.manage',
            'inventory.view',
            'inventory.receive',
            'inventory.adjust',
            'inventory.inspect_returns',
            'customers.view',
            'customers.create',
            'customers.update',
            'customers.export',
            'orders.view',
            'orders.create',
            'orders.update',
            'orders.cancel',
            'orders.export',
            'orders.import',
            'fulfillment.prepare',
            'fulfillment.mark_ready',
            'fulfillment.dispatch',
            'confirmation.view_queue',
            'confirmation.process_assigned',
            'confirmation.assign',
            'confirmation.reassign',
            'confirmation.escalate',
            'confirmation.manage_settings',
            'followup.view_cases',
            'followup.create_case',
            'followup.process_assigned',
            'followup.assign',
            'followup.resolve',
            'followup.manage_settings',
            'delivery.view_accounts',
            'delivery.manage_accounts',
            'delivery.create_shipment',
            'delivery.cancel_shipment',
            'delivery.sync_tracking',
            'finance.view_reports',
            'finance.reconcile_cod',
            'finance.record_adjustments',
            'billing.view_subscription',
            'billing.view_invoices',
            'analytics.view_commerce',
            'analytics.view_operations',
            'analytics.view_finance',
            'integrations.manage_api_keys',
            'integrations.manage_webhooks',
        ],
        OrganizationRole::StoreManager->value => [
            'organizations.view',
            'stores.view',
            'stores.update',
            'stores.manage_theme',
            'products.view',
            'products.create',
            'products.update',
            'categories.manage',
            'collections.manage',
            'inventory.view',
            'customers.view',
            'orders.view',
            'orders.create',
            'orders.update',
            'analytics.view_commerce',
        ],
        OrganizationRole::SalesOperator->value => [
            'organizations.view',
            'products.view',
            'customers.view',
            'customers.create',
            'customers.update',
            'orders.view',
            'orders.create',
            'orders.update',
        ],
        OrganizationRole::CatalogManager->value => [
            'organizations.view',
            'products.view',
            'products.create',
            'products.update',
            'products.archive',
            'categories.manage',
            'collections.manage',
            'inventory.view',
        ],
        OrganizationRole::InventoryOperator->value => [
            'organizations.view',
            'products.view',
            'inventory.view',
            'inventory.receive',
            'inventory.adjust',
            'inventory.inspect_returns',
            'fulfillment.prepare',
            'fulfillment.mark_ready',
            'orders.view',
        ],
        OrganizationRole::DeliveryOperator->value => [
            'organizations.view',
            'orders.view',
            'fulfillment.prepare',
            'fulfillment.mark_ready',
            'fulfillment.dispatch',
            'delivery.view_accounts',
            'delivery.create_shipment',
            'delivery.cancel_shipment',
            'delivery.sync_tracking',
        ],
        OrganizationRole::ConfirmationAgent->value => [
            'organizations.view',
            'confirmation.process_assigned',
        ],
        OrganizationRole::ConfirmationSupervisor->value => [
            'organizations.view',
            'orders.view',
            'orders.update',
            'confirmation.view_queue',
            'confirmation.process_assigned',
            'confirmation.assign',
            'confirmation.reassign',
            'confirmation.escalate',
            'confirmation.manage_settings',
            'analytics.view_operations',
        ],
        OrganizationRole::FollowupAgent->value => [
            'organizations.view',
            'followup.process_assigned',
        ],
        OrganizationRole::FollowupSupervisor->value => [
            'organizations.view',
            'orders.view',
            'followup.view_cases',
            'followup.create_case',
            'followup.process_assigned',
            'followup.assign',
            'followup.resolve',
            'followup.manage_settings',
            'delivery.sync_tracking',
            'analytics.view_operations',
        ],
        OrganizationRole::Accountant->value => [
            'organizations.view',
            'orders.view',
            'finance.view_reports',
            'finance.reconcile_cod',
            'finance.record_adjustments',
            'billing.view_subscription',
            'billing.view_invoices',
            'analytics.view_finance',
        ],
    ];

    /**
     * @return list<string>
     */
    public static function permissionsForRole(OrganizationRole $role): array
    {
        return self::ROLE_MAP[$role->value];
    }

    public static function membershipHasPermission(OrganizationMembership $membership, string $permission): bool
    {
        $revoked = $membership->permissions_revoked ?? [];
        if (in_array($permission, $revoked, true)) {
            return false;
        }

        $granted = $membership->permissions_granted ?? [];
        if (in_array($permission, $granted, true)) {
            return true;
        }

        $rolePermissions = self::permissionsForRole($membership->role);

        return in_array('*', $rolePermissions, true) || in_array($permission, $rolePermissions, true);
    }
}
