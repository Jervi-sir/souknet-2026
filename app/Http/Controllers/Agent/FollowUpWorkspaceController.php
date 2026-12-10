<?php

declare(strict_types=1);

namespace App\Http\Controllers\Agent;

use App\Domains\Agents\Enums\AgentScope;
use App\Domains\Agents\Enums\OperationalDepartment;
use App\Domains\Agents\Models\Agent;
use App\Domains\Delivery\Models\ShipmentTrackingEvent;
use App\Domains\FollowUp\Actions\RecordFollowUpAttemptAction;
use App\Domains\FollowUp\Enums\FollowUpCaseStatus;
use App\Domains\FollowUp\Enums\FollowUpOutcome;
use App\Domains\FollowUp\Enums\FollowUpReason;
use App\Domains\FollowUp\Enums\FollowUpTarget;
use App\Domains\FollowUp\Models\FollowUpAssignment;
use App\Domains\FollowUp\Models\FollowUpAttempt;
use App\Domains\FollowUp\Models\FollowUpCase;
use App\Domains\Orders\Enums\OrderStatus;
use App\Domains\Orders\Models\Order;
use App\Domains\Orders\Models\OrderItem;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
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
        abort_unless($user->isFollowupAgent(), 403);

        $agentProfiles = Agent::query()
            ->where('user_id', $user->id)
            ->where('is_active', true)
            ->orderBy('id')
            ->get()
            ->filter(static fn (Agent $agent): bool => $agent->belongsToDepartment(OperationalDepartment::Followup))
            ->values();

        $primaryAgent = $agentProfiles->first();
        $agentIds = $agentProfiles->pluck('id');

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

        $todayStart = now()->utc()->startOfDay();
        $attemptsToday = 0;
        $resolvedToday = 0;
        $resolvingOutcomes = array_map(
            static fn (FollowUpOutcome $outcome): string => $outcome->value,
            array_values(array_filter(
                FollowUpOutcome::cases(),
                static fn (FollowUpOutcome $outcome): bool => $outcome->resolvesCase(),
            )),
        );

        if ($agentIds->isNotEmpty()) {
            $attemptsToday = FollowUpAttempt::query()
                ->whereIn('agent_id', $agentIds)
                ->where('created_at', '>=', $todayStart)
                ->count();

            $resolvedToday = FollowUpAttempt::query()
                ->whereIn('agent_id', $agentIds)
                ->where('created_at', '>=', $todayStart)
                ->whereIn('outcome', $resolvingOutcomes)
                ->count();
        }

        return Inertia::render('agent/followup/workspace', [
            'agent' => $primaryAgent !== null ? [
                'ulid' => $primaryAgent->ulid,
                'availability' => $primaryAgent->availability->value,
                'max_active_assignments' => $primaryAgent->max_active_assignments,
                'scope' => $primaryAgent->scope->value,
            ] : null,
            'stats' => [
                'assigned_count' => count($cases),
                'attempts_today' => $attemptsToday,
                'resolved_today' => $resolvedToday,
                'max_active_assignments' => $primaryAgent->max_active_assignments ?? 0,
            ],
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

    public function demoAssign(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);
        abort_unless($user->isFollowupAgent(), 403);

        $agent = Agent::query()
            ->where('user_id', $user->id)
            ->where('is_active', true)
            ->orderBy('id')
            ->get()
            ->first(static fn (Agent $candidate): bool => $candidate->belongsToDepartment(OperationalDepartment::Followup));

        abort_if($agent === null, 403);

        $assignedCaseIds = FollowUpAssignment::query()
            ->whereNull('released_at')
            ->select('followup_case_id');

        $caseQuery = FollowUpCase::query()
            ->with('order')
            ->whereNotIn('status', [FollowUpCaseStatus::Resolved->value, FollowUpCaseStatus::Closed->value])
            ->whereNotIn('id', $assignedCaseIds);

        if ($agent->scope === AgentScope::Organization && $agent->organization_id !== null) {
            $caseQuery->where('organization_id', $agent->organization_id);
        }

        $existingCase = $caseQuery->inRandomOrder()->first();

        if ($existingCase !== null && $existingCase->order !== null) {
            DB::transaction(static function () use ($existingCase, $agent): void {
                $now = now()->utc();
                $existingCase->update(['status' => FollowUpCaseStatus::Assigned]);

                FollowUpAssignment::query()->create([
                    'organization_id' => $existingCase->organization_id,
                    'followup_case_id' => $existingCase->id,
                    'agent_id' => $agent->id,
                    'assigned_at' => $now,
                    'expires_at' => $now->copy()->addMinutes(30),
                ]);
            });

            return back()->with('status', "Follow-up case for {$existingCase->order->reference} assigned to your queue.");
        }

        // Otherwise pick a random active order that has no follow-up case yet.
        $existingCaseOrderIds = FollowUpCase::query()->select('order_id');
        $orderQuery = Order::query()
            ->whereNotIn('status', [OrderStatus::Cancelled->value, OrderStatus::Completed->value])
            ->whereNotIn('id', $existingCaseOrderIds);

        if ($agent->scope === AgentScope::Organization && $agent->organization_id !== null) {
            $orderQuery->where('organization_id', $agent->organization_id);
        }

        $scopedStoreIds = $agent->scopedStoreIds();
        if ($scopedStoreIds !== []) {
            $orderQuery->whereIn('store_id', $scopedStoreIds);
        }

        $order = $orderQuery->inRandomOrder()->first();

        if ($order === null) {
            return back()->with('status', 'No orders available for follow-up assignment.');
        }

        DB::transaction(static function () use ($order, $agent): void {
            $now = now()->utc();

            $case = FollowUpCase::query()->create([
                'ulid' => (string) Str::ulid(),
                'organization_id' => $order->organization_id,
                'order_id' => $order->id,
                'reason' => FollowUpReason::DeliveryFailed,
                'status' => FollowUpCaseStatus::Assigned,
                'attempt_count' => 0,
                'max_attempts' => 3,
                'next_eligible_at' => $now,
            ]);

            FollowUpAssignment::query()->create([
                'organization_id' => $order->organization_id,
                'followup_case_id' => $case->id,
                'agent_id' => $agent->id,
                'assigned_at' => $now,
                'expires_at' => $now->copy()->addMinutes(30),
            ]);
        });

        return back()->with('status', "Follow-up case for {$order->reference} assigned to your queue.");
    }

    public function resolved(Request $request): Response
    {
        $user = $request->user();
        abort_if($user === null, 401);
        abort_unless($user->isFollowupAgent(), 403);

        $agentIds = Agent::query()
            ->where('user_id', $user->id)
            ->where('is_active', true)
            ->orderBy('id')
            ->get()
            ->filter(static fn (Agent $agent): bool => $agent->belongsToDepartment(OperationalDepartment::Followup))
            ->pluck('id');

        $resolvingOutcomes = array_map(
            static fn (FollowUpOutcome $outcome): string => $outcome->value,
            array_values(array_filter(
                FollowUpOutcome::cases(),
                static fn (FollowUpOutcome $outcome): bool => $outcome->resolvesCase(),
            )),
        );

        $resolvedCases = [];
        if ($agentIds->isNotEmpty()) {
            $attempts = FollowUpAttempt::query()
                ->with([
                    'followUpCase.organization:id,name',
                    'followUpCase.order.store:id,name',
                    'followUpCase.order.items',
                ])
                ->whereIn('agent_id', $agentIds)
                ->whereIn('outcome', $resolvingOutcomes)
                ->orderByDesc('created_at')
                ->limit(100)
                ->get();

            foreach ($attempts as $attempt) {
                $case = $attempt->followUpCase;
                $order = $case?->order;
                if ($case === null || $order === null) {
                    continue;
                }

                $resolvedCases[] = [
                    'id' => $attempt->id,
                    'resolved_at' => $attempt->created_at->toIso8601String(),
                    'outcome_label' => $attempt->outcome->label(),
                    'target' => $attempt->target->value,
                    'notes' => $attempt->notes,
                    'reason' => $case->reason->label(),
                    'organization_name' => $case->organization->name ?? '',
                    'store_name' => $order->store?->name,
                    'order' => [
                        'ulid' => $order->ulid,
                        'reference' => $order->reference,
                        'customer_name' => $order->customer_name,
                        'customer_phone' => $order->customer_phone,
                        'wilaya_name' => $order->wilaya_name,
                        'commune_name' => $order->commune_name,
                        'total_minor' => $order->total_minor,
                        'currency_code' => $order->currency_code,
                        'status' => $order->status->value,
                        'delivery_status' => $order->delivery_status->value,
                        'items' => $order->items->map(static fn (OrderItem $item): array => [
                            'id' => $item->id,
                            'product_name' => $item->product_name,
                            'variant_name' => $item->variant_name,
                            'quantity' => $item->quantity,
                        ])->all(),
                    ],
                ];
            }
        }

        return Inertia::render('agent/followup/resolved', [
            'cases' => $resolvedCases,
        ]);
    }
}
