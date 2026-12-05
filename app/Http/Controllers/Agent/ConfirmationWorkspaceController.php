<?php

declare(strict_types=1);

namespace App\Http\Controllers\Agent;

use App\Domains\Agents\Actions\UpdateAgentAvailabilityAction;
use App\Domains\Agents\Enums\AgentAvailability;
use App\Domains\Agents\Models\Agent;
use App\Domains\Confirmation\Actions\RecordConfirmationAttemptAction;
use App\Domains\Confirmation\Enums\CallOutcome;
use App\Domains\Confirmation\Models\ConfirmationAssignment;
use App\Domains\Confirmation\Models\ConfirmationAttempt;
use App\Domains\Confirmation\Models\ConfirmationTask;
use App\Domains\Orders\Enums\ConfirmationStatus;
use App\Domains\Orders\Models\OrderItem;
use App\Domains\Orders\Models\OrderTimelineEvent;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class ConfirmationWorkspaceController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $agentProfiles = Agent::query()
            ->where('user_id', $user->id)
            ->where('is_active', true)
            ->orderBy('id')
            ->get();

        $primaryAgent = $agentProfiles->first();
        $agentIds = $agentProfiles->pluck('id');

        $assignedTasks = [];
        if ($agentIds->isNotEmpty()) {
            $assignments = ConfirmationAssignment::query()
                ->with([
                    'task.order.items',
                    'task.order.timelineEvents.actor:id,name',
                    'task.attempts.agent.user:id,name',
                    'task.organization:id,name',
                ])
                ->whereIn('agent_id', $agentIds)
                ->whereNull('released_at')
                ->orderBy('assigned_at')
                ->get();

            foreach ($assignments as $assignment) {
                $task = $assignment->task;
                $order = $task?->order;
                if ($task === null || $order === null) {
                    continue;
                }

                $assignedTasks[] = [
                    'ulid' => $task->ulid,
                    'organization_name' => $task->organization->name ?? '',
                    'status' => $task->status->value,
                    'priority' => $task->priority,
                    'attempt_count' => $task->attempt_count,
                    'max_attempts' => $task->max_attempts,
                    'expires_at' => $assignment->expires_at->toIso8601String(),
                    'order' => [
                        'reference' => $order->reference,
                        'customer_name' => $order->customer_name,
                        'customer_phone' => $order->customer_phone,
                        'wilaya_name' => $order->wilaya_name,
                        'commune_name' => $order->commune_name,
                        'delivery_address' => $order->delivery_address,
                        'total_minor' => $order->total_minor,
                        'currency_code' => $order->currency_code,
                        'notes' => $order->notes,
                        'items' => $order->items->map(static fn (OrderItem $item): array => [
                            'id' => $item->id,
                            'product_name' => $item->product_name,
                            'variant_name' => $item->variant_name,
                            'quantity' => $item->quantity,
                            'line_total_minor' => $item->line_total_minor,
                            'currency_code' => $item->currency_code,
                        ])->all(),
                        'timeline' => $order->timelineEvents->map(static fn (OrderTimelineEvent $e): array => [
                            'id' => $e->id,
                            'summary' => $e->summary,
                            'actor_name' => $e->actor->name ?? 'System',
                            'created_at' => $e->created_at->toIso8601String(),
                        ])->all(),
                    ],
                    'attempts' => $task->attempts->map(static fn (ConfirmationAttempt $a): array => [
                        'id' => $a->id,
                        'outcome' => $a->outcome->value,
                        'outcome_label' => $a->outcome->label(),
                        'agent_name' => $a->agent->user->name ?? 'Agent',
                        'notes' => $a->notes,
                        'callback_at' => $a->callback_at?->toIso8601String(),
                        'created_at' => $a->created_at->toIso8601String(),
                    ])->all(),
                ];
            }
        }

        $outcomes = array_map(
            static fn (CallOutcome $outcome): array => [
                'value' => $outcome->value,
                'label' => $outcome->label(),
            ],
            CallOutcome::cases(),
        );

        return Inertia::render('agent/confirmation/workspace', [
            'agent' => $primaryAgent !== null ? [
                'ulid' => $primaryAgent->ulid,
                'availability' => $primaryAgent->availability->value,
                'max_active_assignments' => $primaryAgent->max_active_assignments,
                'scope' => $primaryAgent->scope->value,
            ] : null,
            'tasks' => $assignedTasks,
            'outcomes' => $outcomes,
        ]);
    }

    public function updateAvailability(
        Request $request,
        UpdateAgentAvailabilityAction $updateAvailability,
    ): RedirectResponse {
        $user = $request->user();
        abort_if($user === null, 401);

        /** @var array{availability: string} $validated */
        $validated = $request->validate([
            'availability' => ['required', 'string', Rule::in(array_map(static fn (AgentAvailability $a): string => $a->value, AgentAvailability::cases()))],
        ]);

        $availability = AgentAvailability::from($validated['availability']);

        $agents = Agent::query()
            ->where('user_id', $user->id)
            ->where('is_active', true)
            ->get();

        foreach ($agents as $agent) {
            $updateAvailability->execute($agent, $availability);
        }

        return back()->with('status', "Availability set to {$availability->value}.");
    }

    public function startTask(ConfirmationTask $task): RedirectResponse
    {
        Gate::authorize('process', $task);

        if ($task->status === ConfirmationStatus::Assigned) {
            $task->update(['status' => ConfirmationStatus::InProgress]);
            $task->order()->update(['confirmation_status' => ConfirmationStatus::InProgress]);
        }

        return back();
    }

    public function recordAttempt(
        Request $request,
        ConfirmationTask $task,
        RecordConfirmationAttemptAction $recordAttempt,
    ): RedirectResponse {
        Gate::authorize('process', $task);

        /** @var array{outcome: string, notes?: string|null, callback_at?: string|null} $validated */
        $validated = $request->validate([
            'outcome' => ['required', 'string', Rule::in(array_map(static fn (CallOutcome $o): string => $o->value, CallOutcome::cases()))],
            'notes' => ['nullable', 'string', 'max:1000'],
            'callback_at' => ['nullable', 'date'],
        ]);

        $user = $request->user();
        abort_if($user === null, 401);

        $assignment = ConfirmationAssignment::query()
            ->with('agent')
            ->where('confirmation_task_id', $task->id)
            ->whereNull('released_at')
            ->whereHas('agent', static fn ($q) => $q->where('user_id', $user->id)->where('is_active', true))
            ->firstOrFail();

        $agent = $assignment->agent;
        abort_if($agent === null, 403);

        try {
            $recordAttempt->execute(
                task: $task,
                agent: $agent,
                outcome: CallOutcome::from($validated['outcome']),
                notes: $validated['notes'] ?? null,
                callbackAt: isset($validated['callback_at']) ? Carbon::parse($validated['callback_at']) : null,
                actor: $user,
            );
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['outcome' => $e->getMessage()]);
        }

        return back()->with('status', 'Call attempt recorded.');
    }
}
