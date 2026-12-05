<?php

declare(strict_types=1);

namespace App\Domains\Platform\Enums;

enum PlatformRole: string
{
    case Admin = 'platform_admin';
    case Moderator = 'platform_moderator';
    case OpsManager = 'platform_ops_manager';
    case Support = 'platform_support';

    public function label(): string
    {
        return match ($this) {
            self::Admin => 'Platform Administrator',
            self::Moderator => 'Platform Moderator',
            self::OpsManager => 'Platform Operations Manager',
            self::Support => 'Platform Support Operator',
        };
    }

    /**
     * @return list<string>
     */
    public function permissions(): array
    {
        return match ($this) {
            self::Admin => ['*'],
            self::Moderator => [
                'platform.view_overview',
                'platform.moderate_businesses',
            ],
            self::OpsManager => [
                'platform.view_overview',
                'platform.manage_shared_agents',
                'platform.view_audit_logs',
            ],
            self::Support => [
                'platform.view_overview',
                'platform.view_audit_logs',
            ],
        };
    }
}
