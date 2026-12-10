import { Head, router, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    Clock,
    Headset,
    ListChecks,
    Phone,
    PhoneCall,
    PlusCircle,
    Send,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import InputError from '@/components/input-error';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { update as updateAvailability } from '@/routes/agent/availability';
import { demoAssign, workspace } from '@/routes/agent/confirmation';
import { store as recordAttempt } from '@/routes/agent/confirmation/attempts';

type AssignedTask = {
    ulid: string;
    organization_name: string;
    status: string;
    priority: number;
    attempt_count: number;
    max_attempts: number;
    expires_at: string;
    order: {
        reference: string;
        customer_name: string;
        customer_phone: string;
        wilaya_name: string | null;
        commune_name: string | null;
        delivery_address: string | null;
        total_minor: number;
        currency_code: string;
        notes: string | null;
        items: Array<{
            id: number;
            product_name: string;
            variant_name: string;
            quantity: number;
            line_total_minor: number;
            currency_code: string;
        }>;
        timeline: Array<{
            id: number;
            summary: string;
            actor_name: string;
            created_at: string;
        }>;
    };
    attempts: Array<{
        id: number;
        outcome: string;
        outcome_label: string;
        agent_name: string;
        notes: string | null;
        callback_at: string | null;
        created_at: string;
    }>;
};

type AgentWorkspaceProps = {
    agent: {
        ulid: string;
        availability: string;
        max_active_assignments: number;
        scope: string;
    } | null;
    stats: {
        assigned_count: number;
        attempts_today: number;
        confirmed_today: number;
        max_active_assignments: number;
    };
    tasks: AssignedTask[];
    outcomes: Array<{ value: string; label: string }>;
};

export default function ConfirmationAgentWorkspace({
    agent,
    stats,
    tasks,
    outcomes,
}: AgentWorkspaceProps) {
    const [selectedUlid, setSelectedUlid] = useState<string | null>(
        tasks[0]?.ulid ?? null,
    );

    const activeTask =
        tasks.find((t) => t.ulid === selectedUlid) ?? tasks[0] ?? null;

    const attemptForm = useForm({
        outcome: 'confirmed',
        notes: '',
        callback_at: '',
    });

    const [assigningDemo, setAssigningDemo] = useState(false);

    const handleAvailabilityChange = (availability: string) => {
        router.patch(
            updateAvailability().url,
            { availability },
            { preserveScroll: true },
        );
    };

    const handleDemoAssign = () => {
        setAssigningDemo(true);
        router.post(
            demoAssign().url,
            {},
            {
                preserveScroll: true,
                onFinish: () => setAssigningDemo(false),
            },
        );
    };

    const handleSubmitAttempt = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (activeTask === null) {
            return;
        }

        attemptForm.transform((data) => ({
            outcome: data.outcome,
            notes: data.notes || null,
            callback_at:
                data.outcome === 'callback_requested' && data.callback_at
                    ? data.callback_at
                    : null,
        }));

        attemptForm.post(recordAttempt(activeTask.ulid).url, {
            preserveScroll: true,
            onSuccess: () => {
                attemptForm.reset('notes', 'callback_at');
            },
        });
    };

    return (
        <>
            <Head title="Confirmation Agent Workspace" />
            <div className="flex flex-1 flex-col gap-5 ">
                <PageHeader
                    title="Confirmation Workspace"
                    description={
                        agent
                            ? `Assigned queue (${tasks.length}/${agent.max_active_assignments}) · Scope: ${agent.scope}`
                            : 'You are not enrolled as an active confirmation agent yet.'
                    }
                    actions={
                        agent ? (
                            <div className="flex flex-wrap items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleDemoAssign}
                                    disabled={assigningDemo}
                                >
                                    <PlusCircle className="me-1.5 size-4" />
                                    {assigningDemo
                                        ? 'Assigning...'
                                        : 'Pick Unconfirmed Order'}
                                </Button>
                                <span className="text-xs text-muted-foreground">
                                    Status:
                                </span>
                                <Select
                                    value={agent.availability}
                                    onValueChange={handleAvailabilityChange}
                                >
                                    <SelectTrigger className="h-8 w-36">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="available">
                                            Available
                                        </SelectItem>
                                        <SelectItem value="busy">
                                            Busy
                                        </SelectItem>
                                        <SelectItem value="offline">
                                            Offline (Release)
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        ) : null
                    }
                />

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded border border-border bg-card p-3.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Assigned Queue</span>
                            <ListChecks className="size-4 text-muted-foreground" />
                        </div>
                        <div className="mt-1.5 text-xl font-semibold tabular-nums">
                            {stats.assigned_count}
                            {stats.max_active_assignments > 0
                                ? ` / ${stats.max_active_assignments}`
                                : ''}
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Calls Today</span>
                            <PhoneCall className="size-4 text-muted-foreground" />
                        </div>
                        <div className="mt-1.5 text-xl font-semibold tabular-nums">
                            {stats.attempts_today}
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Confirmed Today</span>
                            <CheckCircle2 className="size-4 text-emerald-600" />
                        </div>
                        <div className="mt-1.5 text-xl font-semibold tabular-nums">
                            {stats.confirmed_today}
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Agent Status</span>
                            <Headset className="size-4 text-muted-foreground" />
                        </div>
                        <div className="mt-1.5">
                            <StatusBadge
                                label={agent?.availability ?? 'unassigned'}
                                tone={
                                    agent?.availability === 'available'
                                        ? 'success'
                                        : agent?.availability === 'busy'
                                            ? 'warning'
                                            : 'neutral'
                                }
                            />
                        </div>
                    </div>
                </div>

                {activeTask === null ? (
                    <EmptyState
                        icon={Headset}
                        title="No confirmation tasks assigned"
                        description="Stay set to Available to receive orders automatically from the fair-assignment queue."
                        action={
                            agent ? (
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={handleDemoAssign}
                                    disabled={assigningDemo}
                                >
                                    <PlusCircle className="me-1.5 size-4" />
                                    {assigningDemo
                                        ? 'Assigning...'
                                        : 'Pick Unconfirmed Order'}
                                </Button>
                            ) : undefined
                        }
                    />
                ) : (
                    <div className="grid gap-5 lg:grid-cols-12">
                        {/* Left Pane: Assigned Queue */}
                        <div className="space-y-2 lg:col-span-3">
                            <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                Assigned Queue ({tasks.length})
                            </h2>
                            <div className="space-y-2">
                                {tasks.map((task) => {
                                    const isSelected =
                                        task.ulid === activeTask.ulid;
                                    return (
                                        <button
                                            key={task.ulid}
                                            type="button"
                                            onClick={() =>
                                                setSelectedUlid(task.ulid)
                                            }
                                            className={`w-full rounded border p-3 text-start transition-colors ${isSelected
                                                ? 'border-primary bg-accent/50'
                                                : 'border-border bg-card hover:bg-secondary/40'
                                                }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span
                                                    dir="ltr"
                                                    className="text-xs font-semibold text-foreground"
                                                >
                                                    {task.order.reference}
                                                </span>
                                                <span className="text-xs text-muted-foreground tabular-nums">
                                                    {task.attempt_count}/
                                                    {task.max_attempts}
                                                </span>
                                            </div>
                                            <div className="mt-1 truncate text-sm font-medium text-foreground">
                                                {task.order.customer_name}
                                            </div>
                                            <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                                                <span className="truncate">
                                                    {task.organization_name}
                                                </span>
                                                <MoneyDisplay
                                                    amountMinor={
                                                        task.order.total_minor
                                                    }
                                                    currency={
                                                        task.order.currency_code
                                                    }
                                                />
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Center Pane: Active Order + Call Outcome Form */}
                        <div className="space-y-5 lg:col-span-6">
                            <div className="rounded border border-border bg-card p-5">
                                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                                    <div>
                                        <div className="text-xs text-muted-foreground">
                                            {activeTask.organization_name}
                                        </div>
                                        <h2 className="text-lg font-semibold text-foreground">
                                            {activeTask.order.customer_name}
                                        </h2>
                                        <p className="text-xs text-muted-foreground">
                                            {[
                                                activeTask.order.wilaya_name,
                                                activeTask.order.commune_name,
                                                activeTask.order
                                                    .delivery_address,
                                            ]
                                                .filter(Boolean)
                                                .join(' · ') ||
                                                'No address provided'}
                                        </p>
                                    </div>
                                    <Button asChild size="sm">
                                        <a
                                            href={`tel:${activeTask.order.customer_phone}`}
                                            dir="ltr"
                                            className="tabular-nums"
                                        >
                                            <Phone className="me-1.5 size-3.5" />
                                            {activeTask.order.customer_phone}
                                        </a>
                                    </Button>
                                </div>

                                <div className="mt-4 space-y-2 text-sm">
                                    {activeTask.order.items.map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex items-center justify-between"
                                        >
                                            <span>
                                                <span className="font-medium tabular-nums">
                                                    {item.quantity}×
                                                </span>{' '}
                                                {item.product_name}
                                            </span>
                                            <MoneyDisplay
                                                amountMinor={
                                                    item.line_total_minor
                                                }
                                                currency={item.currency_code}
                                            />
                                        </div>
                                    ))}
                                    <div className="flex items-center justify-between border-t border-border pt-2 font-semibold text-foreground">
                                        <span>Total COD</span>
                                        <MoneyDisplay
                                            amountMinor={
                                                activeTask.order.total_minor
                                            }
                                            currency={
                                                activeTask.order.currency_code
                                            }
                                        />
                                    </div>
                                </div>
                            </div>

                            <form
                                onSubmit={handleSubmitAttempt}
                                className="space-y-4 rounded border border-border bg-card p-5"
                            >
                                <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                    <PhoneCall className="size-4 text-muted-foreground" />
                                    Record Call Outcome
                                </h3>

                                <div className="space-y-1.5">
                                    <Label htmlFor="outcome">Outcome</Label>
                                    <Select
                                        value={attemptForm.data.outcome}
                                        onValueChange={(value) =>
                                            attemptForm.setData(
                                                'outcome',
                                                value,
                                            )
                                        }
                                    >
                                        <SelectTrigger id="outcome">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {outcomes.map((o) => (
                                                <SelectItem
                                                    key={o.value}
                                                    value={o.value}
                                                >
                                                    {o.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={attemptForm.errors.outcome}
                                    />
                                </div>

                                {attemptForm.data.outcome ===
                                    'callback_requested' && (
                                        <div className="space-y-1.5">
                                            <Label htmlFor="callback_at">
                                                Callback Date & Time
                                            </Label>
                                            <Input
                                                id="callback_at"
                                                type="datetime-local"
                                                dir="ltr"
                                                value={attemptForm.data.callback_at}
                                                onChange={(e) =>
                                                    attemptForm.setData(
                                                        'callback_at',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                    )}

                                <div className="space-y-1.5">
                                    <Label htmlFor="notes">Call Notes</Label>
                                    <Input
                                        id="notes"
                                        value={attemptForm.data.notes}
                                        onChange={(e) =>
                                            attemptForm.setData(
                                                'notes',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Customer instructions, preferred delivery time..."
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    disabled={attemptForm.processing}
                                    className="w-full"
                                >
                                    <Send className="me-1.5 size-4" />
                                    {attemptForm.processing
                                        ? 'Submitting...'
                                        : 'Save Call Outcome'}
                                </Button>
                            </form>
                        </div>

                        {/* Right Pane: Previous Attempts & Timeline */}
                        <div className="space-y-4 lg:col-span-3">
                            <div className="rounded border border-border bg-card p-4">
                                <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                    Previous Attempts (
                                    {activeTask.attempts.length})
                                </h3>
                                {activeTask.attempts.length === 0 ? (
                                    <p className="mt-2 text-xs text-muted-foreground">
                                        No previous contact attempts recorded.
                                    </p>
                                ) : (
                                    <ul className="mt-3 space-y-2.5 text-xs">
                                        {activeTask.attempts.map((a) => (
                                            <li
                                                key={a.id}
                                                className="border-b border-border pb-2 last:border-0"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <StatusBadge
                                                        label={a.outcome_label}
                                                        tone="neutral"
                                                    />
                                                    <span className="text-muted-foreground">
                                                        {a.agent_name}
                                                    </span>
                                                </div>
                                                {a.notes && (
                                                    <p className="mt-1 text-foreground">
                                                        {a.notes}
                                                    </p>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>

                            <div className="rounded border border-border bg-card p-4">
                                <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                    <Clock className="size-3.5" />
                                    Order Timeline
                                </h3>
                                <ol className="mt-3 space-y-2 border-s border-border ps-3 text-xs">
                                    {activeTask.order.timeline.map((event) => (
                                        <li key={event.id}>
                                            <div className="font-medium text-foreground">
                                                {event.summary}
                                            </div>
                                            <div className="text-muted-foreground">
                                                {event.actor_name}
                                            </div>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

ConfirmationAgentWorkspace.layout = {
    breadcrumbs: [
        { title: 'Agent Portal', href: workspace() },
        { title: 'Confirmation Workspace', href: workspace() },
    ],
};
