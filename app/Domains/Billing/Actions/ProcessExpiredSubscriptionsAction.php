<?php

declare(strict_types=1);

namespace App\Domains\Billing\Actions;

use App\Domains\Billing\Enums\SubscriptionStatus;
use App\Domains\Billing\Models\Subscription;

/**
 * Transitions expired subscriptions into grace_period and then expired without deleting any business data (BR-06).
 */
final class ProcessExpiredSubscriptionsAction
{
    public const int DEFAULT_GRACE_DAYS = 7;

    public function execute(): int
    {
        $now = now()->utc();
        $updated = 0;

        $endedActive = Subscription::query()
            ->whereIn('status', [SubscriptionStatus::Active, SubscriptionStatus::Trialing])
            ->whereNotNull('current_period_ends_at')
            ->where('current_period_ends_at', '<=', $now)
            ->get();

        foreach ($endedActive as $sub) {
            $sub->update([
                'status' => SubscriptionStatus::GracePeriod,
                'grace_ends_at' => $now->copy()->addDays(self::DEFAULT_GRACE_DAYS),
            ]);
            $updated++;
        }

        $endedGrace = Subscription::query()
            ->where('status', SubscriptionStatus::GracePeriod)
            ->whereNotNull('grace_ends_at')
            ->where('grace_ends_at', '<=', $now)
            ->get();

        foreach ($endedGrace as $sub) {
            $sub->update(['status' => SubscriptionStatus::Expired]);
            $updated++;
        }

        return $updated;
    }
}
