<?php

declare(strict_types=1);

namespace App\Domains\Agents\Enums;

enum AgentScope: string
{
    case Organization = 'organization';
    case PlatformShared = 'platform_shared';
}
