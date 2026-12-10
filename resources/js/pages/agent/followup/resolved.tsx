import { Head } from '@inertiajs/react';
import { CheckCircle2, PhoneCall } from 'lucide-react';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import {
    resolved as resolvedRoute,
    workspace,
} from '@/routes/agent/followup';

type ResolvedFollowUpEntry = {
    id: number;
    resolved_at: string;
    outcome_label: string;
    target: string;
    notes: string | null;
    reason: string;
    organization_name: string;
    store_name: string | null;
    order: {
        ulid: string;
        reference: string;
        customer_name: string;
        customer_phone: string;
        wilaya_name: string | null;
        commune_name: string | null;
        total_minor: number;
        currency_code: string;
        status: string;
        delivery_status: string;
        items: Array<{
            id: number;
            product_name: string;
            variant_name: string;
            quantity: number;
        }>;
    };
};

type ResolvedCasesProps = {
    cases: ResolvedFollowUpEntry[];
};

export default function FollowUpAgentResolved({ cases }: ResolvedCasesProps) {
    return (
        <>
            <Head title="Resolved Follow-Up Cases" />
            <div className="flex flex-1 flex-col gap-4">
                <PageHeader
                    title="Resolved Cases"
                    description={`History of follow-up cases resolved by you (${cases.length}).`}
                />

                {cases.length === 0 ? (
                    <EmptyState
                        icon={CheckCircle2}
                        title="No resolved cases yet"
                        description="Cases you resolve in the Follow-Up Workspace will appear here."
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Order
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Customer
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Issue & Resolution
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Items
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Total COD
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Resolved At
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {cases.map((entry) => (
                                    <tr key={entry.id}>
                                        <td className="px-4 py-3">
                                            <div className="font-semibold text-foreground">
                                                {entry.order.reference}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {entry.organization_name}
                                                {entry.store_name
                                                    ? ` · ${entry.store_name}`
                                                    : ''}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-foreground">
                                                {entry.order.customer_name}
                                            </div>
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <span
                                                    dir="ltr"
                                                    className="tabular-nums"
                                                >
                                                    {entry.order.customer_phone}
                                                </span>
                                                <a
                                                    href={`tel:${entry.order.customer_phone}`}
                                                    className="inline-flex items-center gap-0.5 text-emerald-600 hover:underline"
                                                >
                                                    <PhoneCall className="size-3" />
                                                    Call
                                                </a>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <StatusBadge
                                                    label={entry.outcome_label}
                                                    tone="success"
                                                />
                                                <StatusBadge
                                                    label={entry.target}
                                                    tone="neutral"
                                                />
                                            </div>
                                            <div className="mt-1 text-xs text-muted-foreground">
                                                {entry.reason}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-muted-foreground">
                                            <div className="space-y-0.5">
                                                {entry.order.items.map(
                                                    (item) => (
                                                        <div key={item.id}>
                                                            <span className="font-medium text-foreground">
                                                                {item.quantity}x
                                                            </span>{' '}
                                                            {item.product_name}
                                                            {item.variant_name
                                                                ? ` (${item.variant_name})`
                                                                : ''}
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-end font-semibold">
                                            <MoneyDisplay
                                                amountMinor={
                                                    entry.order.total_minor
                                                }
                                                currency={
                                                    entry.order.currency_code
                                                }
                                            />
                                        </td>
                                        <td
                                            dir="ltr"
                                            className="px-4 py-3 text-end text-xs text-muted-foreground tabular-nums"
                                        >
                                            {new Date(
                                                entry.resolved_at,
                                            ).toLocaleString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </>
    );
}

FollowUpAgentResolved.layout = {
    breadcrumbs: [
        { title: 'Agent Portal', href: workspace() },
        { title: 'Resolved Cases', href: resolvedRoute() },
    ],
};
