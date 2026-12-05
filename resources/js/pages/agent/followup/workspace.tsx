import { Head, useForm } from '@inertiajs/react';
import { LifeBuoy, Phone, Send, Truck } from 'lucide-react';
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
import { dashboard } from '@/routes';
import { workspace } from '@/routes/agent/followup';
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
    cases: AssignedFollowUpCase[];
    outcomes: Array<{ value: string; label: string }>;
};

export default function FollowUpAgentWorkspace({
    cases,
    outcomes,
}: FollowUpWorkspaceProps) {
    const [selectedUlid, setSelectedUlid] = useState<string | null>(
        cases[0]?.ulid ?? null,
    );
    const activeCase =
        cases.find((c) => c.ulid === selectedUlid) ?? cases[0] ?? null;

    const form = useForm({
        target: 'customer',
        outcome: 'redelivery_scheduled',
        notes: '',
    });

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
            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                <PageHeader
                    title="Follow-Up Workspace"
                    description={`Assigned exception cases (${cases.length}). Contact customers or carriers to resolve delivery issues.`}
                />

                {activeCase === null ? (
                    <EmptyState
                        icon={LifeBuoy}
                        title="No follow-up cases assigned"
                        description="Assigned delivery exception cases will appear here automatically."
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
        { title: 'Dashboard', href: dashboard() },
        { title: 'Follow-Up Workspace', href: workspace() },
    ],
};
