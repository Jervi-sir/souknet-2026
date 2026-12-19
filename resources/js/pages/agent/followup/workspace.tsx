import { Head, router, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    LifeBuoy,
    ListChecks,
    Phone,
    PhoneCall,
    PlusCircle,
    Send,
    Truck,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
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
import { demoAssign, workspace } from '@/routes/agent/followup';
import { store as recordAttempt } from '@/routes/agent/followup/attempts';

type AssignedFollowUpCase = {
    ulid: string;
    organization_name: string;
    reason: string;
    status: string;
    attempt_count: number;
    order: {
        reference: string;
        customer_name: string;
        customer_phone: string;
        wilaya_name: string | null;
        delivery_address: string | null;
        total_minor: number;
        currency_code: string;
    };
    shipment: {
        tracking_number: string | null;
        status: string;
        raw_provider_status: string | null;
        events: Array<{
            id: number;
            raw_status: string;
            normalized_status: string;
            location: string | null;
            received_at: string;
        }>;
    } | null;
    attempts: Array<{
        id: number;
        target: string;
        outcome_label: string;
        agent_name: string;
        notes: string | null;
        created_at: string;
    }>;
};

type FollowUpWorkspaceProps = {
    agent: {
        ulid: string;
        availability: string;
        max_active_assignments: number;
        scope: string;
    } | null;
    stats: {
        assigned_count: number;
        attempts_today: number;
        resolved_today: number;
        max_active_assignments: number;
    };
    cases: AssignedFollowUpCase[];
    outcomes: Array<{ value: string; label: string }>;
};

export default function FollowUpAgentWorkspace({
    agent,
    stats,
    cases,
    outcomes,
}: FollowUpWorkspaceProps) {
    const [selectedUlid, setSelectedUlid] = useState<string | null>(
        cases[0]?.ulid ?? null,
    );
    const [assigningDemo, setAssigningDemo] = useState(false);
    const activeCase =
        cases.find((c) => c.ulid === selectedUlid) ?? cases[0] ?? null;

    const form = useForm({
        target: 'customer',
        outcome: 'redelivery_scheduled',
        notes: '',
    });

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

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (activeCase === null) return;

        form.post(recordAttempt(activeCase.ulid).url, {
            preserveScroll: true,
            onSuccess: () => form.reset('notes'),
        });
    };

    return (
        <>
            <Head title="Follow-Up Agent Workspace" />
            <div className="flex flex-1 flex-col gap-5">
                <PageHeader
                    title="Follow-Up Workspace"
                    description={
                        agent
                            ? `Assigned exception cases (${cases.length}/${agent.max_active_assignments}) · Scope: ${agent.scope}`
                            : 'Contact customers or carriers to resolve delivery issues.'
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
                                        : 'Pick Unresolved Case'}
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
                            <span>Assigned Cases</span>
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
                            <span>Attempts Today</span>
                            <PhoneCall className="size-4 text-muted-foreground" />
                        </div>
                        <div className="mt-1.5 text-xl font-semibold tabular-nums">
                            {stats.attempts_today}
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Resolved Today</span>
                            <CheckCircle2 className="size-4 text-emerald-600" />
                        </div>
                        <div className="mt-1.5 text-xl font-semibold tabular-nums">
                            {stats.resolved_today}
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Agent Status</span>
                            <LifeBuoy className="size-4 text-muted-foreground" />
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

                {activeCase === null ? (
                    <EmptyState
                        icon={LifeBuoy}
                        title="No follow-up cases assigned"
                        description="Assigned delivery exception cases will appear here automatically."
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
                                        : 'Pick Unresolved Case'}
                                </Button>
                            ) : undefined
                        }
                    />
                ) : (
                    <div className="grid gap-5 lg:grid-cols-12">
                        <div className="space-y-2 lg:col-span-3">
                            <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                Assigned Cases ({cases.length})
                            </h2>
                            {cases.map((c) => (
                                <button
                                    key={c.ulid}
                                    type="button"
                                    onClick={() => setSelectedUlid(c.ulid)}
                                    className={`w-full rounded border p-3 text-start ${
                                        c.ulid === activeCase.ulid
                                            ? 'border-primary bg-accent/50'
                                            : 'border-border bg-card hover:bg-secondary/40'
                                    }`}
                                >
                                    <div
                                        dir="ltr"
                                        className="text-xs font-semibold text-foreground"
                                    >
                                        {c.order.reference}
                                    </div>
                                    <div className="mt-1 text-sm font-medium text-foreground">
                                        {c.reason}
                                    </div>
                                    <div className="mt-1 text-xs text-muted-foreground">
                                        {c.organization_name}
                                    </div>
                                </button>
                            ))}
                        </div>

                        <div className="space-y-5 lg:col-span-6">
                            <div className="rounded border border-border bg-card p-5">
                                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                                    <div>
                                        <StatusBadge
                                            label={activeCase.reason}
                                            tone="warning"
                                        />
                                        <h2 className="mt-2 text-lg font-semibold text-foreground">
                                            {activeCase.order.customer_name}
                                        </h2>
                                        <p className="text-xs text-muted-foreground">
                                            {activeCase.order.wilaya_name ?? ''}{' '}
                                            {activeCase.order
                                                .delivery_address ?? ''}
                                        </p>
                                    </div>
                                    <div className="text-end">
                                        <Button asChild size="sm">
                                            <a
                                                href={`tel:${activeCase.order.customer_phone}`}
                                                dir="ltr"
                                                className="tabular-nums"
                                            >
                                                <Phone className="me-1.5 size-3.5" />
                                                {
                                                    activeCase.order
                                                        .customer_phone
                                                }
                                            </a>
                                        </Button>
                                        <div className="mt-2 text-xs font-medium text-foreground">
                                            <MoneyDisplay
                                                amountMinor={
                                                    activeCase.order.total_minor
                                                }
                                                currency={
                                                    activeCase.order
                                                        .currency_code
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>

                                {activeCase.shipment && (
                                    <div className="mt-4 flex items-center justify-between text-xs">
                                        <span className="flex items-center gap-1.5 text-muted-foreground">
                                            <Truck className="size-3.5" />
                                            Tracking:{' '}
                                            <strong
                                                dir="ltr"
                                                className="text-foreground"
                                            >
                                                {
                                                    activeCase.shipment
                                                        .tracking_number
                                                }
                                            </strong>
                                        </span>
                                        <StatusBadge
                                            label={activeCase.shipment.status}
                                            tone="destructive"
                                        />
                                    </div>
                                )}
                            </div>

                            <form
                                onSubmit={handleSubmit}
                                className="space-y-4 rounded border border-border bg-card p-5"
                            >
                                <h3 className="text-sm font-semibold text-foreground">
                                    Log Follow-Up Action
                                </h3>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="target">
                                            Contacted Party
                                        </Label>
                                        <Select
                                            value={form.data.target}
                                            onValueChange={(v) =>
                                                form.setData('target', v)
                                            }
                                        >
                                            <SelectTrigger id="target">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="customer">
                                                    Customer
                                                </SelectItem>
                                                <SelectItem value="carrier">
                                                    Delivery Company
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="outcome">Outcome</Label>
                                        <Select
                                            value={form.data.outcome}
                                            onValueChange={(v) =>
                                                form.setData('outcome', v)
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
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="notes">Notes</Label>
                                    <Input
                                        id="notes"
                                        value={form.data.notes}
                                        onChange={(e) =>
                                            form.setData(
                                                'notes',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Redelivery requested for tomorrow morning..."
                                    />
                                </div>
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                    className="w-full"
                                >
                                    <Send className="me-1.5 size-4" />
                                    Save Follow-Up Attempt
                                </Button>
                            </form>
                        </div>

                        <div className="space-y-4 lg:col-span-3">
                            <div className="rounded border border-border bg-card p-4">
                                <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                    Carrier Tracking History
                                </h3>
                                {activeCase.shipment &&
                                activeCase.shipment.events.length > 0 ? (
                                    <ul className="mt-3 space-y-2 border-s border-border ps-3 text-xs">
                                        {activeCase.shipment.events.map(
                                            (ev) => (
                                                <li key={ev.id}>
                                                    <div className="font-medium text-foreground">
                                                        {ev.raw_status}
                                                    </div>
                                                    <div className="text-muted-foreground">
                                                        {ev.normalized_status}
                                                        {ev.location
                                                            ? ` · ${ev.location}`
                                                            : ''}
                                                    </div>
                                                </li>
                                            ),
                                        )}
                                    </ul>
                                ) : (
                                    <p className="mt-2 text-xs text-muted-foreground">
                                        No tracking events yet.
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

FollowUpAgentWorkspace.layout = {
    breadcrumbs: [
        { title: 'Agent Portal', href: workspace() },
        { title: 'Follow-Up Workspace', href: workspace() },
    ],
};
