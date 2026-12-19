<?php

declare(strict_types=1);

namespace App\Http\Controllers\Agent;

use App\Domains\Agents\Actions\UpdateAgentAvailabilityAction;
use App\Domains\Agents\Enums\AgentAvailability;
use App\Domains\Agents\Enums\AgentScope;
use App\Domains\Agents\Enums\OperationalDepartment;
use App\Domains\Agents\Models\Agent;
use App\Domains\Catalogs\Models\Commune;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Confirmation\Actions\RecordConfirmationAttemptAction;
use App\Domains\Confirmation\Enums\CallOutcome;
use App\Domains\Confirmation\Enums\ConfirmationPoolType;
use App\Domains\Confirmation\Models\ConfirmationAssignment;
use App\Domains\Confirmation\Models\ConfirmationAttempt;
use App\Domains\Confirmation\Models\ConfirmationTask;
use App\Domains\Delivery\Models\DeliveryAccount;
use App\Domains\Inventory\Exceptions\InsufficientStockException;
use App\Domains\Orders\Actions\UpdateOrderAction;
use App\Domains\Orders\Enums\ConfirmationStatus;
use App\Domains\Orders\Enums\OrderStatus;
use App\Domains\Orders\Models\Order;
use App\Domains\Orders\Models\OrderItem;
use App\Domains\Orders\Models\OrderTimelineEvent;
use App\Domains\Products\Enums\ProductStatus;
use App\Domains\Products\Models\Product;
use App\Domains\Products\Models\ProductVariant;
use App\Domains\Stores\Models\StoreProductPublication;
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

class ConfirmationWorkspaceController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_if($user === null, 401);
        abort_unless($user->isConfirmationAgent(), 403);

        $agentProfiles = Agent::query()
            ->where('user_id', $user->id)
            ->where('is_active', true)
            ->orderBy('id')
            ->get()
            ->filter(static fn (Agent $agent): bool => $agent->belongsToDepartment(OperationalDepartment::Confirmation))
            ->values();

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

            $orgIds = $assignments
                ->map(static fn (ConfirmationAssignment $a): ?int => $a->task?->organization_id)
                ->filter()
                ->unique()
                ->values()
                ->all();

            /** @var array<int, list<array{product_id: int, variant_id: int, product_name: string, variant_name: string, price_minor: int, currency_code: string, available_qty: int, track_inventory: bool, allow_overselling: bool}>> $catalogByOrg */
            $catalogByOrg = [];
            if ($orgIds !== []) {
                $products = Product::query()
                    ->with(['variants.inventoryItem'])
                    ->whereIn('organization_id', $orgIds)
                    ->where('status', ProductStatus::Active)
                    ->orderBy('name')
                    ->get();

                foreach ($products as $product) {
                    foreach ($product->variants as $variant) {
                        if (! $variant->is_active) {
                            continue;
                        }

                        $catalogByOrg[$product->organization_id][] = [
                            'product_id' => $product->id,
                            'variant_id' => $variant->id,
                            'product_name' => $product->name,
                            'variant_name' => $variant->name,
                            'price_minor' => $variant->price_minor,
                            'currency_code' => $variant->currency_code,
                            'available_qty' => $variant->inventoryItem?->availableQty() ?? 0,
                            'track_inventory' => $product->track_inventory,
                            'allow_overselling' => $product->allow_overselling,
                        ];
                    }
                }
            }

            /** @var array<int, list<array{id: int, label: string, company_name: string, company_code: string, home_fee_minor: int|null, desk_fee_minor: int|null}>> $deliveryAccountsByOrg */
            $deliveryAccountsByOrg = [];
            if ($orgIds !== []) {
                $accounts = DeliveryAccount::query()
                    ->with('company:id,name,code')
                    ->whereIn('organization_id', $orgIds)
                    ->where('is_active', true)
                    ->orderBy('id')
                    ->get();

                foreach ($accounts as $account) {
                    /** @var array<string, mixed> $settings */
                    $settings = $account->settings ?? [];
                    $deliveryAccountsByOrg[$account->organization_id][] = [
                        'id' => $account->id,
                        'label' => $account->label,
                        'company_name' => $account->company->name ?? 'Carrier',
                        'company_code' => $account->company->code ?? '',
                        'home_fee_minor' => is_numeric($settings['home_fee_minor'] ?? null)
                            ? (int) $settings['home_fee_minor']
                            : null,
                        'desk_fee_minor' => is_numeric($settings['desk_fee_minor'] ?? null)
                            ? (int) $settings['desk_fee_minor']
                            : null,
                    ];
                }
            }

            foreach ($assignments as $assignment) {
                $task = $assignment->task;
                $order = $task?->order;
                if ($task === null || $order === null) {
                    continue;
                }

                /** @var array<string, mixed> $orderMeta */
                $orderMeta = $order->metadata ?? [];

                $assignedTasks[] = [
                    'ulid' => $task->ulid,
                    'organization_name' => $task->organization->name ?? '',
                    'status' => $task->status->value,
                    'priority' => $task->priority,
                    'attempt_count' => $task->attempt_count,
                    'max_attempts' => $task->max_attempts,
                    'expires_at' => $assignment->expires_at->toIso8601String(),
                    'catalog' => $this->catalogForOrder($order, $catalogByOrg[$task->organization_id] ?? []),
                    'delivery_accounts' => $deliveryAccountsByOrg[$task->organization_id] ?? [],
                    'order' => [
                        'reference' => $order->reference,
                        'customer_name' => $order->customer_name,
                        'customer_phone' => $order->customer_phone,
                        'wilaya_id' => $order->wilaya_id,
                        'wilaya_name' => $order->wilaya_name,
                        'commune_id' => $order->commune_id,
                        'commune_name' => $order->commune_name,
                        'delivery_type' => is_string($orderMeta['delivery_type'] ?? null) ? $orderMeta['delivery_type'] : 'home',
                        'desk_name' => is_string($orderMeta['desk_name'] ?? null) ? $orderMeta['desk_name'] : null,
                        'preferred_delivery_account_id' => is_numeric($orderMeta['preferred_delivery_account_id'] ?? null)
                            ? (int) $orderMeta['preferred_delivery_account_id']
                            : null,
                        'delivery_address' => $order->delivery_address,
                        'subtotal_minor' => $order->subtotal_minor,
                        'delivery_fee_minor' => $order->delivery_fee_minor,
                        'discount_minor' => $order->discount_minor,
                        'total_minor' => $order->total_minor,
                        'currency_code' => $order->currency_code,
                        'notes' => $order->notes,
                        'items' => $order->items->map(static fn (OrderItem $item): array => [
                            'id' => $item->id,
                            'product_variant_id' => $item->product_variant_id,
                            'product_name' => $item->product_name,
                            'variant_name' => $item->variant_name,
                            'unit_price_minor' => $item->unit_price_minor,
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

        $todayStart = now()->utc()->startOfDay();
        $attemptsToday = 0;
        $confirmedToday = 0;
        if ($agentIds->isNotEmpty()) {
            $attemptsToday = ConfirmationAttempt::query()
                ->whereIn('agent_id', $agentIds)
                ->where('created_at', '>=', $todayStart)
                ->count();

            $confirmedToday = ConfirmationAttempt::query()
                ->whereIn('agent_id', $agentIds)
                ->where('created_at', '>=', $todayStart)
                ->where('outcome', CallOutcome::Confirmed)
                ->count();
        }

        $wilayas = Wilaya::query()
            ->where('is_active', true)
            ->orderBy('code')
            ->get(['id', 'code', 'name_fr'])
            ->map(fn (Wilaya $w): array => [
                'id' => $w->id,
                'code' => $w->code,
                'label' => "{$w->code} - {$w->name_fr}",
                'home_fee_minor' => $this->resolveDeliveryFeeMinor($w->code, 'home'),
                'desk_fee_minor' => $this->resolveDeliveryFeeMinor($w->code, 'desk'),
                'desks' => [
                    "{$w->name_fr} Centre — Stop Desk",
                    "{$w->name_fr} Gare / Relay Hub",
                ],
            ])
            ->all();

        $communes = Commune::query()
            ->where('is_active', true)
            ->orderBy('name_fr')
            ->get(['id', 'wilaya_id', 'name_fr'])
            ->map(static fn (Commune $c): array => [
                'id' => $c->id,
                'wilaya_id' => $c->wilaya_id,
                'label' => $c->name_fr,
            ])
            ->all();

        return Inertia::render('agent/confirmation/workspace', [
            'agent' => $primaryAgent !== null ? [
                'ulid' => $primaryAgent->ulid,
                'availability' => $primaryAgent->availability->value,
                'max_active_assignments' => $primaryAgent->max_active_assignments,
                'scope' => $primaryAgent->scope->value,
            ] : null,
            'stats' => [
                'assigned_count' => count($assignedTasks),
                'attempts_today' => $attemptsToday,
                'confirmed_today' => $confirmedToday,
                'max_active_assignments' => $primaryAgent->max_active_assignments ?? 0,
            ],
            'tasks' => $assignedTasks,
            'outcomes' => $outcomes,
            'wilayas' => $wilayas,
            'communes' => $communes,
        ]);
    }

    public function updateAvailability(
        Request $request,
        UpdateAgentAvailabilityAction $updateAvailability,
    ): RedirectResponse {
        $user = $request->user();
        abort_if($user === null, 401);
        abort_unless($user->isConfirmationAgent() || $user->isFollowupAgent(), 403);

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

    public function updateOrderItems(
        Request $request,
        ConfirmationTask $task,
        UpdateOrderAction $updateOrder,
    ): RedirectResponse {
        Gate::authorize('process', $task);

        /** @var array{items: list<array{product_variant_id: int, quantity: int}>} $validated */
        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1', 'max:25'],
            'items.*.product_variant_id' => ['required', 'integer'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:100'],
        ]);

        $order = $task->order;
        abort_if($order === null, 404);

        if ($order->store_id !== null) {
            $hasStorePublications = StoreProductPublication::query()
                ->where('organization_id', $order->organization_id)
                ->where('store_id', $order->store_id)
                ->exists();

            if ($hasStorePublications) {
                $allowedProductIds = StoreProductPublication::query()
                    ->where('organization_id', $order->organization_id)
                    ->where('store_id', $order->store_id)
                    ->where('is_published', true)
                    ->pluck('product_id')
                    ->merge($order->items()->pluck('product_id'))
                    ->filter()
                    ->unique()
                    ->all();

                $requestedVariantIds = array_column($validated['items'], 'product_variant_id');
                $validStoreVariantCount = ProductVariant::query()
                    ->where('organization_id', $order->organization_id)
                    ->whereIn('id', $requestedVariantIds)
                    ->whereIn('product_id', $allowedProductIds)
                    ->count();

                if ($validStoreVariantCount !== count(array_unique($requestedVariantIds))) {
                    return back()->withErrors([
                        'items' => 'Selected products must belong to the same store as this order.',
                    ]);
                }
            }
        }

        /** @var array<string, mixed> $metadata */
        $metadata = $order->metadata ?? [];

        try {
            $updateOrder->execute($order, [
                'customer_name' => $order->customer_name,
                'customer_phone' => $order->customer_phone,
                'secondary_phone' => is_string($metadata['secondary_phone'] ?? null) ? $metadata['secondary_phone'] : null,
                'customer_email' => $order->customer_email,
                'wilaya_id' => $order->wilaya_id,
                'commune_id' => $order->commune_id,
                'delivery_type' => is_string($metadata['delivery_type'] ?? null) ? $metadata['delivery_type'] : 'home',
                'desk_name' => is_string($metadata['desk_name'] ?? null) ? $metadata['desk_name'] : null,
                'delivery_address' => $order->delivery_address,
                'delivery_fee_minor' => $order->delivery_fee_minor,
                'discount_minor' => $order->discount_minor,
                'notes' => $order->notes,
                'items' => $validated['items'],
            ], $request->user());
        } catch (InsufficientStockException|InvalidArgumentException $e) {
            return back()->withErrors(['items' => $e->getMessage()]);
        }

        return back()->with('status', 'Order items updated.');
    }

    public function updateDeliveryDetails(
        Request $request,
        ConfirmationTask $task,
        UpdateOrderAction $updateOrder,
    ): RedirectResponse {
        Gate::authorize('process', $task);

        /** @var array{
         *     wilaya_id: int,
         *     commune_id?: int|null,
         *     delivery_type: string,
         *     desk_name?: string|null,
         *     delivery_address?: string|null,
         *     delivery_account_id?: int|null
         * } $validated
         */
        $validated = $request->validate([
            'wilaya_id' => ['required', 'integer', 'exists:wilayas,id'],
            'commune_id' => ['nullable', 'integer', 'exists:communes,id'],
            'delivery_type' => ['required', 'string', Rule::in(['home', 'desk'])],
            'desk_name' => ['nullable', 'string', 'max:255'],
            'delivery_address' => ['nullable', 'string', 'max:500'],
            'delivery_account_id' => ['nullable', 'integer'],
        ]);

        $order = $task->order;
        abort_if($order === null, 404);
        $order->loadMissing('items');

        $wilaya = Wilaya::query()->findOrFail($validated['wilaya_id']);

        if (isset($validated['commune_id'])) {
            $communeValid = Commune::query()
                ->whereKey($validated['commune_id'])
                ->where('wilaya_id', $wilaya->id)
                ->exists();
            if (! $communeValid) {
                return back()->withErrors([
                    'delivery' => 'Selected commune does not belong to the chosen wilaya.',
                ]);
            }
        }

        $account = null;
        if (isset($validated['delivery_account_id'])) {
            $account = DeliveryAccount::query()
                ->whereKey($validated['delivery_account_id'])
                ->where('organization_id', $order->organization_id)
                ->where('is_active', true)
                ->first();

            if ($account === null) {
                return back()->withErrors([
                    'delivery' => 'Selected delivery account is not available for this merchant.',
                ]);
            }
        }

        $deliveryType = $validated['delivery_type'];
        $deliveryFeeMinor = $this->resolveDeliveryFeeMinor($wilaya->code, $deliveryType);
        if ($account !== null) {
            /** @var array<string, mixed> $settings */
            $settings = $account->settings ?? [];
            $feeKey = $deliveryType === 'desk' ? 'desk_fee_minor' : 'home_fee_minor';
            if (is_numeric($settings[$feeKey] ?? null)) {
                $deliveryFeeMinor = max(0, (int) $settings[$feeKey]);
            }
        }

        /** @var array<string, mixed> $metadata */
        $metadata = $order->metadata ?? [];
        $itemsPayload = $order->items
            ->filter(static fn (OrderItem $i): bool => $i->product_variant_id !== null)
            ->map(static fn (OrderItem $i): array => [
                'product_variant_id' => (int) $i->product_variant_id,
                'quantity' => $i->quantity,
            ])
            ->values()
            ->all();

        try {
            $updatedOrder = $updateOrder->execute($order, [
                'customer_name' => $order->customer_name,
                'customer_phone' => $order->customer_phone,
                'secondary_phone' => is_string($metadata['secondary_phone'] ?? null) ? $metadata['secondary_phone'] : null,
                'customer_email' => $order->customer_email,
                'wilaya_id' => $wilaya->id,
                'commune_id' => $validated['commune_id'] ?? null,
                'delivery_type' => $deliveryType,
                'desk_name' => $deliveryType === 'desk' ? ($validated['desk_name'] ?? null) : null,
                'delivery_address' => $deliveryType === 'home' ? ($validated['delivery_address'] ?? null) : null,
                'delivery_fee_minor' => $deliveryFeeMinor,
                'discount_minor' => $order->discount_minor,
                'notes' => $order->notes,
                'items' => $itemsPayload,
            ], $request->user());
        } catch (InsufficientStockException|InvalidArgumentException $e) {
            return back()->withErrors(['delivery' => $e->getMessage()]);
        }

        /** @var array<string, mixed> $updatedMeta */
        $updatedMeta = $updatedOrder->metadata ?? [];
        if ($account !== null) {
            $updatedMeta['preferred_delivery_account_id'] = $account->id;
            $updatedMeta['preferred_delivery_account_label'] = $account->label;
        } else {
            unset($updatedMeta['preferred_delivery_account_id'], $updatedMeta['preferred_delivery_account_label']);
        }
        $updatedOrder->update(['metadata' => $updatedMeta]);

        return back()->with('status', 'Delivery details updated.');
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

    public function demoAssign(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);
        abort_unless($user->isConfirmationAgent(), 403);

        $agent = Agent::query()
            ->where('user_id', $user->id)
            ->where('is_active', true)
            ->orderBy('id')
            ->get()
            ->first(static fn (Agent $candidate): bool => $candidate->belongsToDepartment(OperationalDepartment::Confirmation));

        abort_if($agent === null, 403);

        $assignedOrderIds = ConfirmationTask::query()
            ->whereHas('assignments', static fn ($q) => $q->whereNull('released_at'))
            ->select('order_id');

        $orderQuery = Order::query()
            ->whereNotIn('status', [OrderStatus::Cancelled->value, OrderStatus::Completed->value])
            ->whereIn('confirmation_status', [
                ConfirmationStatus::Pending->value,
                ConfirmationStatus::Queued->value,
                ConfirmationStatus::NotRequired->value,
            ])
            ->whereNotIn('id', $assignedOrderIds);

        if ($agent->scope === AgentScope::Organization && $agent->organization_id !== null) {
            $orderQuery->where('organization_id', $agent->organization_id);
        }

        $scopedStoreIds = $agent->scopedStoreIds();
        if ($scopedStoreIds !== []) {
            $orderQuery->whereIn('store_id', $scopedStoreIds);
        }

        $order = $orderQuery->inRandomOrder()->first();

        if ($order === null) {
            return back()->with('status', 'No unconfirmed orders available to assign.');
        }

        DB::transaction(static function () use ($order, $agent): void {
            $now = now()->utc();
            $poolType = $agent->scope === AgentScope::PlatformShared
                ? ConfirmationPoolType::SouknetShared
                : ConfirmationPoolType::Merchant;

            $task = ConfirmationTask::query()
                ->where('order_id', $order->id)
                ->first();

            if ($task === null) {
                $task = ConfirmationTask::query()->create([
                    'ulid' => (string) Str::ulid(),
                    'organization_id' => $order->organization_id,
                    'order_id' => $order->id,
                    'pool_type' => $poolType,
                    'status' => ConfirmationStatus::Assigned,
                    'priority' => 1,
                    'attempt_count' => 0,
                    'max_attempts' => 3,
                    'next_eligible_at' => $now,
                ]);
            } else {
                $task->update([
                    'status' => ConfirmationStatus::Assigned,
                    'next_eligible_at' => $now,
                ]);
            }

            ConfirmationAssignment::query()->create([
                'organization_id' => $order->organization_id,
                'confirmation_task_id' => $task->id,
                'agent_id' => $agent->id,
                'assigned_at' => $now,
                'expires_at' => $now->copy()->addMinutes(30),
            ]);

            $order->update(['confirmation_status' => ConfirmationStatus::Assigned]);
        });

        return back()->with('status', "Order {$order->reference} assigned to your queue.");
    }

    public function confirmed(Request $request): Response
    {
        $user = $request->user();
        abort_if($user === null, 401);
        abort_unless($user->isConfirmationAgent(), 403);

        $agentIds = Agent::query()
            ->where('user_id', $user->id)
            ->where('is_active', true)
            ->orderBy('id')
            ->get()
            ->filter(static fn (Agent $agent): bool => $agent->belongsToDepartment(OperationalDepartment::Confirmation))
            ->pluck('id');

        $confirmedOrders = [];
        if ($agentIds->isNotEmpty()) {
            $attempts = ConfirmationAttempt::query()
                ->with([
                    'task.organization:id,name',
                    'task.order.store:id,name',
                    'task.order.items',
                ])
                ->whereIn('agent_id', $agentIds)
                ->where('outcome', CallOutcome::Confirmed)
                ->orderByDesc('created_at')
                ->limit(100)
                ->get();

            foreach ($attempts as $attempt) {
                $task = $attempt->task;
                $order = $task?->order;
                if ($task === null || $order === null) {
                    continue;
                }

                $confirmedOrders[] = [
                    'id' => $attempt->id,
                    'confirmed_at' => $attempt->created_at->toIso8601String(),
                    'notes' => $attempt->notes,
                    'organization_name' => $task->organization->name ?? '',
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
                        'fulfillment_status' => $order->fulfillment_status->value,
                        'delivery_status' => $order->delivery_status->value,
                        'items' => $order->items->map(static fn (OrderItem $item): array => [
                            'id' => $item->id,
                            'product_name' => $item->product_name,
                            'variant_name' => $item->variant_name,
                            'quantity' => $item->quantity,
                            'line_total_minor' => $item->line_total_minor,
                            'currency_code' => $item->currency_code,
                        ])->all(),
                    ],
                ];
            }
        }

        return Inertia::render('agent/confirmation/confirmed', [
            'orders' => $confirmedOrders,
        ]);
    }

    public function history(Request $request): Response
    {
        $user = $request->user();
        abort_if($user === null, 401);
        abort_unless($user->isConfirmationAgent(), 403);

        $agentIds = Agent::query()
            ->where('user_id', $user->id)
            ->get()
            ->filter(static fn (Agent $agent): bool => $agent->belongsToDepartment(OperationalDepartment::Confirmation))
            ->pluck('id');

        $outcomeFilter = is_string($request->query('outcome')) ? trim($request->query('outcome')) : '';
        $validOutcome = CallOutcome::tryFrom($outcomeFilter);
        $search = is_string($request->query('q')) ? trim($request->query('q')) : '';

        $attemptsData = [];
        if ($agentIds->isNotEmpty()) {
            $query = ConfirmationAttempt::query()
                ->with([
                    'task.order.items',
                    'task.order.store:id,name',
                    'task.organization:id,name',
                ])
                ->whereIn('agent_id', $agentIds)
                ->orderByDesc('id');

            if ($validOutcome !== null) {
                $query->where('outcome', $validOutcome);
            }

            if ($search !== '') {
                $query->whereHas('task.order', static function ($q) use ($search): void {
                    $q->where('reference', 'ilike', "%{$search}%")
                        ->orWhere('customer_name', 'ilike', "%{$search}%")
                        ->orWhere('customer_phone', 'ilike', "%{$search}%");
                });
            }

            $attempts = $query->limit(150)->get();

            foreach ($attempts as $attempt) {
                $task = $attempt->task;
                $order = $task?->order;
                if ($task === null || $order === null) {
                    continue;
                }

                $attemptsData[] = [
                    'id' => $attempt->id,
                    'outcome' => $attempt->outcome->value,
                    'outcome_label' => $attempt->outcome->label(),
                    'notes' => $attempt->notes,
                    'callback_at' => $attempt->callback_at?->toIso8601String(),
                    'created_at' => $attempt->created_at->toIso8601String(),
                    'organization_name' => $task->organization->name ?? '',
                    'store_name' => $order->store?->name,
                    'order' => [
                        'ulid' => $order->ulid,
                        'reference' => $order->reference,
                        'customer_name' => $order->customer_name,
                        'customer_phone' => $order->customer_phone,
                        'wilaya_name' => $order->wilaya_name,
                        'total_minor' => $order->total_minor,
                        'currency_code' => $order->currency_code,
                        'confirmation_status' => $order->confirmation_status->value,
                        'items_count' => $order->items->sum('quantity'),
                    ],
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

        return Inertia::render('agent/confirmation/history', [
            'attempts' => $attemptsData,
            'outcomes' => $outcomes,
            'filters' => [
                'outcome' => $validOutcome?->value ?? '',
                'q' => $search,
            ],
        ]);
    }

    /**
     * @param  list<array{product_id: int, variant_id: int, product_name: string, variant_name: string, price_minor: int, currency_code: string, available_qty: int, track_inventory: bool, allow_overselling: bool}>  $orgCatalog
     * @return list<array{product_id: int, variant_id: int, product_name: string, variant_name: string, price_minor: int, currency_code: string, available_qty: int, track_inventory: bool, allow_overselling: bool}>
     */
    private function catalogForOrder(Order $order, array $orgCatalog): array
    {
        if ($order->store_id === null || $orgCatalog === []) {
            return $orgCatalog;
        }

        $hasStorePublications = StoreProductPublication::query()
            ->where('organization_id', $order->organization_id)
            ->where('store_id', $order->store_id)
            ->exists();

        if (! $hasStorePublications) {
            return $orgCatalog;
        }

        $allowedProductIds = StoreProductPublication::query()
            ->where('organization_id', $order->organization_id)
            ->where('store_id', $order->store_id)
            ->where('is_published', true)
            ->pluck('product_id')
            ->merge($order->items->pluck('product_id'))
            ->filter()
            ->unique()
            ->all();

        return array_values(array_filter(
            $orgCatalog,
            static fn (array $item): bool => in_array($item['product_id'], $allowedProductIds, true),
        ));
    }

    private function resolveDeliveryFeeMinor(string $wilayaCode, string $deliveryType): int
    {
        if ($wilayaCode === '16') {
            return $deliveryType === 'desk' ? 25000 : 40000;
        }

        return $deliveryType === 'desk' ? 40000 : 60000;
    }
}
