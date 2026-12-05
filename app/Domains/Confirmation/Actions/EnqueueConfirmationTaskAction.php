<?php

declare(strict_types=1);

namespace App\Domains\Confirmation\Actions;

use App\Domains\Authorization\Support\EntitlementChecker;
use App\Domains\Confirmation\Enums\ConfirmationMode;
use App\Domains\Confirmation\Enums\ConfirmationPoolType;
use App\Domains\Confirmation\Models\ConfirmationTask;
use App\Domains\Orders\Actions\RecordOrderTimelineEventAction;
use App\Domains\Orders\Enums\ConfirmationStatus;
use App\Domains\Orders\Models\Order;
use App\Domains\Organizations\Models\Organization;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Idempotently creates a ConfirmationTask for an Order when confirmation is required.
 */
final class EnqueueConfirmationTaskAction
{
    public function __construct(
        private readonly EntitlementChecker $entitlementChecker,
        private readonly RecordOrderTimelineEventAction $recordTimeline,
    ) {}

    public function execute(Order $order, ?ConfirmationMode $overrideMode = null): ?ConfirmationTask
    {
        $existing = ConfirmationTask::query()->where('order_id', $order->id)->first();
        if ($existing !== null) {
            return $existing;
        }

        $organization = Organization::query()->findOrFail($order->organization_id);

        /** @var array<string, mixed> $confSettings */
        $confSettings = is_array($organization->settings['confirmation'] ?? null)
            ? $organization->settings['confirmation']
            : [];

        $modeValue = is_string($confSettings['mode'] ?? null) ? $confSettings['mode'] : ConfirmationMode::None->value;
        $mode = $overrideMode ?? ConfirmationMode::tryFrom($modeValue) ?? ConfirmationMode::None;

        if ($mode === ConfirmationMode::None) {
            return null;
        }

        $poolType = $mode === ConfirmationMode::SouknetShared
            && $this->entitlementChecker->hasFeature($organization, 'souknet_confirmation')
                ? ConfirmationPoolType::SouknetShared
                : ConfirmationPoolType::Merchant;

        $maxAttempts = is_int($confSettings['max_attempts'] ?? null) && $confSettings['max_attempts'] >= 1
            ? $confSettings['max_attempts']
            : 3;

        return DB::transaction(function () use ($order, $organization, $poolType, $maxAttempts): ConfirmationTask {
            $task = ConfirmationTask::query()->create([
                'ulid' => (string) Str::ulid(),
                'organization_id' => $organization->id,
                'order_id' => $order->id,
                'pool_type' => $poolType,
                'status' => ConfirmationStatus::Queued,
                'priority' => 0,
                'attempt_count' => 0,
                'max_attempts' => $maxAttempts,
                'next_eligible_at' => now()->utc(),
            ]);

            $order->update(['confirmation_status' => ConfirmationStatus::Queued]);

            $this->recordTimeline->execute(
                order: $order,
                eventType: 'confirmation.queued',
                summary: "Order queued for {$poolType->value} confirmation.",
                metadata: ['pool_type' => $poolType->value, 'task_ulid' => $task->ulid],
            );

            return $task;
        });
    }
}
