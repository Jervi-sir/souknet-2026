<?php

declare(strict_types=1);

namespace App\Domains\Orders\Enums;

enum ConfirmationStatus: string
{
    case NotRequired = 'not_required';
    case Pending = 'pending';
    case Queued = 'queued';
    case Assigned = 'assigned';
    case InProgress = 'in_progress';
    case Scheduled = 'scheduled';
    case Confirmed = 'confirmed';
    case Rejected = 'rejected';
    case Exhausted = 'exhausted';
}
