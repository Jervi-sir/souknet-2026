<?php

declare(strict_types=1);

namespace App\Domains\FollowUp\Actions;

use App\Domains\Authorization\Support\EntitlementChecker;
use App\Domains\Confirmation\Enums\ConfirmationPoolType;
use App\Domains\FollowUp\Enums\FollowUpCaseStatus;
use App\Domains\FollowUp\Enums\FollowUpMode;
use App\Domains\FollowUp\Enums\FollowUpReason;
use App\Domains\FollowUp\Models\FollowUpCase;
use App\Domains\Orders\Actions\RecordOrderTimelineEventAction;
use App\Domains\Orders\Models\Order;
use App\Domains\Organizations\Models\Organization;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Idempotently opens a FollowUpCase while preventing duplicate active cases for the same (order_id, reason).
 */
final class OpenFollowUpCaseAction
{
    public function __construct(
        private readonly EntitlementChecker $entitlementChecker,
        private readonly RecordOrderTimelineEventAction $recordTimeline,
    ) {}

    public function execute(
        Order $order,
        FollowUpReason $reason,
        ?int $shipmentId = null,
        bool $forceManual = false,
        ?User $actor = null,
    ): ?FollowUpCase {
        $existingActive = FollowUpCase::query()
            ->where('order_id', $order->id)
            ->where('reason', $reason)
            ->whereNotIn('status', [FollowUpCaseStatus::Resolved, FollowUpCaseStatus::Closed])
            ->first();

        if ($existingActive !== null) {
            return $existingActive;
        }

        $organization = Organization::query()->findOrFail($order->organization_id);

        /** @var array<string, mixed> $fuSettings */
        $fuSettings = is_array($organization->settings['followup'] ?? null)
            ? $organization->settings['followup']
            : [];

        $modeValue = is_string($fuSettings['mode'] ?? null) ? $fuSettings['mode'] : FollowUpMode::Disabled->value;
        $mode = FollowUpMode::tryFrom($modeValue) ?? FollowUpMode::Disabled;

        if (! $forceManual && $mode === FollowUpMode::Disabled) {
            return null;
        }

        $poolType = $mode === FollowUpMode::SouknetShared
            && $this->entitlementChecker->hasFeature($organization, 'souknet_followup')
                ? ConfirmationPoolType::SouknetShared
                : ConfirmationPoolType::Merchant;

        return DB::transaction(function () use ($order, $organization, $reason, $shipmentId, $poolType, $actor): FollowUpCase {
            $case = FollowUpCase::query()->create([
                'ulid' => (string) Str::ulid(),
                'organization_id' => $organization->id,
                'order_id' => $order->id,
                'shipment_id' => $shipmentId,
                'pool_type' => $poolType,
                'reason' => $reason,
                'status' => FollowUpCaseStatus::Open,
                'priority' => $reason === FollowUpReason::Returning ? 10 : 0,
                'attempt_count' => 0,
                'next_eligible_at' => now()->utc(),
            ]);

            $this->recordTimeline->execute(
                order: $order,
                eventType: 'followup.case_opened',
                summary: "Follow-up case opened: {$reason->label()}.",
                actor: $actor,
                metadata: ['case_ulid' => $case->ulid, 'reason' => $reason->value],
            );

            return $case;
        });
    }
}
