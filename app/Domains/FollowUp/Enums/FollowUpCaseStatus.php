<?php

declare(strict_types=1);

namespace App\Domains\FollowUp\Enums;

enum FollowUpCaseStatus: string
{
    case Open = 'open';
    case Assigned = 'assigned';
    case InProgress = 'in_progress';
    case Scheduled = 'scheduled';
    case Escalated = 'escalated';
    case Resolved = 'resolved';
    case Closed = 'closed';

    public function isClosedOrResolved(): bool
    {
        return $this === self::Resolved || $this === self::Closed;
    }
}
