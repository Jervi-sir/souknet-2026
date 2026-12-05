<?php

declare(strict_types=1);

namespace App\Http\Controllers\Agent;

use App\Domains\Agents\Models\Agent;
use App\Domains\Delivery\Models\ShipmentTrackingEvent;
use App\Domains\FollowUp\Actions\RecordFollowUpAttemptAction;
use App\Domains\FollowUp\Enums\FollowUpOutcome;
use App\Domains\FollowUp\Enums\FollowUpTarget;
use App\Domains\FollowUp\Models\FollowUpAssignment;
use App\Domains\FollowUp\Models\FollowUpAttempt;
use App\Domains\FollowUp\Models\FollowUpCase;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class FollowUpWorkspaceController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $agentIds = Agent::query()
            ->where('user_id', $user->id)
            ->where('is_active', true)
            ->pluck('id');

        $cases = [];
        if ($agentIds->isNotEmpty()) {
            $assignments = FollowUpAssignment::query()
                ->with([
                    'followUpCase.order',
                    'followUpCase.shipment.trackingEvents',
                    'followUpCase.organization:id,name',
                    'followUpCase.attempts.agent.user:id,name',
                ])
                ->whereIn('agent_id', $agentIds)
                ->whereNull('released_at')
                ->orderBy('assigned_at')
                ->get();

            foreach ($assignments as $assignment) {
                $case = $assignment->followUpCase;
                $order = $case?->order;
                if ($case === null || $order === null) {
                    continue;
                }

                $cases[] = [
                    'ulid' => $case->ulid,
                    'organization_name' => $case->organization->name ?? '',
                    'reason' => $case->reason->label(),
                    'status' => $case->status->value,
                    'attempt_count' => $case->attempt_count,
                    'order' => [
                        'reference' => $order->reference,
                        'customer_name' => $order->customer_name,
                        'customer_phone' => $order->customer_phone,
                        'wilaya_name' => $order->wilaya_name,
                        'delivery_address' => $order->delivery_address,
                        'total_minor' => $order->total_minor,
                        'currency_code' => $order->currency_code,
                    ],
                    'shipment' => $case->shipment !== null ? [
                        'tracking_number' => $case->shipment->tracking_number,
                        'status' => $case->shipment->status->value,
                        'raw_provider_status' => $case->shipment->raw_provider_status,
                        'events' => $case->shipment->trackingEvents->map(static fn (ShipmentTrackingEvent $e): array => [
                            'id' => $e->id,
                            'raw_status' => $e->raw_status,
                            'normalized_status' => $e->normalized_status->value,
                            'location' => $e->location,
                            'received_at' => $e->received_at->toIso8601String(),
                        ])->all(),
                    ] : null,
                    'attempts' => $case->attempts->map(static fn (FollowUpAttempt $a): array => [
                        'id' => $a->id,
                        'target' => $a->target->value,
                        'outcome_label' => $a->outcome->label(),
                        'agent_name' => $a->agent->user->name ?? 'Agent',
                        'notes' => $a->notes,
                        'created_at' => $a->created_at->toIso8601String(),
                    ])->all(),
                ];
            }
        }

        return Inertia::render('agent/followup/workspace', [
            'cases' => $cases,
            'outcomes' => array_map(
                static fn (FollowUpOutcome $o): array => ['value' => $o->value, 'label' => $o->label()],
                FollowUpOutcome::cases(),
            ),
        ]);
    }

    public function recordAttempt(
        Request $request,
        FollowUpCase $followUpCase,
        RecordFollowUpAttemptAction $recordAttempt,
    ): RedirectResponse {
        Gate::authorize('process', $followUpCase);

        /** @var array{target: string, outcome: string, notes?: string|null, callback_at?: string|null} $validated */
        $validated = $request->validate([
            'target' => ['required', 'string', Rule::in(array_map(static fn (FollowUpTarget $t): string => $t->value, FollowUpTarget::cases()))],
            'outcome' => ['required', 'string', Rule::in(array_map(static fn (FollowUpOutcome $o): string => $o->value, FollowUpOutcome::cases()))],
            'notes' => ['nullable', 'string', 'max:1000'],
            'callback_at' => ['nullable', 'date'],
        ]);

        $user = $request->user();
        abort_if($user === null, 401);

        $assignment = FollowUpAssignment::query()
            ->with('agent')
            ->where('followup_case_id', $followUpCase->id)
            ->whereNull('released_at')
            ->whereHas('agent', static fn ($q) => $q->where('user_id', $user->id)->where('is_active', true))
            ->firstOrFail();

        $agent = $assignment->agent;
        abort_if($agent === null, 403);

        try {
            $recordAttempt->execute(
                followUpCase: $followUpCase,
                agent: $agent,
                target: FollowUpTarget::from($validated['target']),
                outcome: FollowUpOutcome::from($validated['outcome']),
                notes: $validated['notes'] ?? null,
                callbackAt: isset($validated['callback_at']) ? Carbon::parse($validated['callback_at']) : null,
                actor: $user,
            );
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['outcome' => $e->getMessage()]);
        }

        return back()->with('status', 'Follow-up attempt recorded.');
    }
}
