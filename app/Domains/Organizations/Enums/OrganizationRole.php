<?php

declare(strict_types=1);

namespace App\Domains\Organizations\Enums;

enum OrganizationRole: string
{
    case Owner = 'owner';
    case Admin = 'admin';
    case StoreManager = 'store_manager';
    case SalesOperator = 'sales_operator';
    case CatalogManager = 'catalog_manager';
    case InventoryOperator = 'inventory_operator';
    case DeliveryOperator = 'delivery_operator';
    case ConfirmationAgent = 'confirmation_agent';
    case ConfirmationSupervisor = 'confirmation_supervisor';
    case FollowupAgent = 'followup_agent';
    case FollowupSupervisor = 'followup_supervisor';
    case Accountant = 'accountant';

    public function label(): string
    {
        return match ($this) {
            self::Owner => 'Owner',
            self::Admin => 'Administrator',
            self::StoreManager => 'Store Manager',
            self::SalesOperator => 'Sales Operator',
            self::CatalogManager => 'Catalog Manager',
            self::InventoryOperator => 'Inventory Operator',
            self::DeliveryOperator => 'Delivery Operator',
            self::ConfirmationAgent => 'Confirmation Agent',
            self::ConfirmationSupervisor => 'Confirmation Supervisor',
            self::FollowupAgent => 'Follow-Up Agent',
            self::FollowupSupervisor => 'Follow-Up Supervisor',
            self::Accountant => 'Accountant',
        };
    }

    /**
     * Roles assignable to team members (excludes primary Owner, which requires explicit ownership transfer).
     *
     * @return list<self>
     */
    public static function assignableRoles(): array
    {
        return array_values(array_filter(
            self::cases(),
            static fn (self $role): bool => $role !== self::Owner,
        ));
    }
}
