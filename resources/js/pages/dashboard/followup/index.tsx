import { Head, Link, router, useForm } from '@inertiajs/react';
import { AlertTriangle, Play, UserPlus } from 'lucide-react';
import type { FormEvent } from 'react';
import { EmptyState } from '@/components/souknet/empty-state';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { dashboard } from '@/routes';
import {
    dispatch,
    index,
    settings as updateSettings,
} from '@/routes/dashboard/followup';
import { enroll } from '@/routes/dashboard/followup/agents';
import { show as showOrder } from '@/routes/dashboard/orders';

type FollowUpDashboardProps = {
    mode: string;
    canUseSouknetShared: boolean;
    canManageSettings: boolean;
    canAssign: boolean;
    cases: Array<{
        ulid: string;
        order_ulid: string;
        order_reference: string;
        customer_name: string;
        customer_phone: string;
        tracking_number: string | null;
        shipment_status: string | null;
        reason: string;
        status: string;
        pool_type: string;
        attempt_count: number;
        assigned_agent_name: string | null;
    }>;
    members: Array<{ user_id: number; name: string; email: string }>;
};

export default function FollowUpDashboard({
    mode,
    canUseSouknetShared,
    canManageSettings,
    canAssign,
    cases,
    members,
}: FollowUpDashboardProps) {
    const modeForm = useForm({ mode });
    const enrollForm = useForm({
        user_id: members[0] ? String(members[0].user_id) : '',
    });

    const handleSaveMode = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        modeForm.patch(updateSettings().url, { preserveScroll: true });
    };

    const handleEnroll = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        enrollForm.transform((d) => ({ user_id: Number(d.user_id) }));
        enrollForm.post(enroll().url, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Follow-Up Cases" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Follow-Up Department"
                    description="Exception-triggered delivery & operational cases. Resolving a case never mutates authoritative shipment status."
                    actions={
                        canAssign ? (
                            <Button
                                size="sm"
                                onClick={() =>
                                    router.post(
                                        dispatch().url,
                                        {},
                                        { preserveScroll: true },
                                    )
                                }
                            >
                                <Play className="me-1.5 size-3.5" />
                                Dispatch Cases Now
                            </Button>
                        ) : null
                    }
                />

                {canManageSettings && (
                    <div className="grid gap-6 lg:grid-cols-2">
                        <form
                            onSubmit={handleSaveMode}
                            className="flex flex-col gap-3 rounded border border-border bg-card p-5 sm:flex-row sm:items-end"
                        >
                            <div className="flex-1 space-y-1.5">
                                <span className="text-xs font-medium text-muted-foreground">
                                    Follow-Up Mode
                                </span>
                                <Select
                                    value={modeForm.data.mode}
                                    onValueChange={(value) =>
                                        modeForm.setData('mode', value)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="disabled">
                                            Disabled
                                        </SelectItem>
                                        <SelectItem value="merchant">
                                            Merchant-Operated Team
                                        </SelectItem>
                                        <SelectItem
                                            value="souknet_shared"
                                            disabled={!canUseSouknetShared}
                                        >
                                            Souknet Shared Follow-Up Pool
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <Button
                                type="submit"
                                size="sm"
                                disabled={modeForm.processing}
                            >
                                Save Mode
                            </Button>
                        </form>

                        <form
                            onSubmit={handleEnroll}
                            className="flex flex-col gap-3 rounded border border-border bg-card p-5 sm:flex-row sm:items-end"
                        >
                            <div className="flex-1 space-y-1.5">
                                <span className="text-xs font-medium text-muted-foreground">
                                    Enroll Follow-Up Agent
                                </span>
                                <Select
                                    value={enrollForm.data.user_id}
                                    onValueChange={(value) =>
                                        enrollForm.setData('user_id', value)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select member" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {members.map((m) => (
                                            <SelectItem
                                                key={m.user_id}
                                                value={String(m.user_id)}
                                            >
                                                {m.name} ({m.email})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <Button
                                type="submit"
                                variant="outline"
                                size="sm"
                                disabled={
                                    enrollForm.processing ||
                                    members.length === 0
                                }
                            >
                                <UserPlus className="me-1.5 size-4" />
                                Enroll
                            </Button>
                        </form>
                    </div>
                )}

                {cases.length === 0 ? (
                    <EmptyState
                        icon={AlertTriangle}
                        title="No follow-up cases"
                        description="Cases open automatically when carrier tracking reports delivery failures or returns (when Follow-Up is enabled)."
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Order / Tracking
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Reason
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Case Status
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Shipment Status
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Agent
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {cases.map((c) => (
                                    <tr key={c.ulid}>
                                        <td className="px-4 py-3">
                                            <Link
                                                href={
                                                    showOrder(c.order_ulid).url
                                                }
                                                dir="ltr"
                                                className="font-medium text-primary hover:underline"
                                            >
                                                {c.order_reference}
                                            </Link>
                                            <div
                                                dir="ltr"
                                                className="text-xs text-muted-foreground"
                                            >
                                                {c.tracking_number ?? '—'}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 font-medium text-foreground">
                                            {c.reason}
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={c.status}
                                                tone={
                                                    c.status === 'resolved' ||
                                                    c.status === 'closed'
                                                        ? 'success'
                                                        : 'warning'
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={
                                                    c.shipment_status ?? 'none'
                                                }
                                                tone="neutral"
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {c.assigned_agent_name ??
                                                'Unassigned'}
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

FollowUpDashboard.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Follow-Up', href: index() },
    ],
};
