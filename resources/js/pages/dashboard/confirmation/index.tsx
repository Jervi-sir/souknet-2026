import { Head, Link, router, useForm } from '@inertiajs/react';
import { PhoneCall, Play, UserPlus } from 'lucide-react';
import type { FormEvent } from 'react';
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
import {
    dispatch,
    index,
    settings as updateSettings,
} from '@/routes/dashboard/confirmation';
import { enroll } from '@/routes/dashboard/confirmation/agents';
import { show as showOrder } from '@/routes/dashboard/orders';

type TaskRow = {
    ulid: string;
    order_ulid: string;
    order_reference: string;
    customer_name: string;
    customer_phone: string;
    total_minor: number;
    currency_code: string;
    pool_type: string;
    status: string;
    priority: number;
    attempt_count: number;
    max_attempts: number;
    assigned_agent_name: string | null;
    next_eligible_at: string;
};

type AgentRow = {
    ulid: string;
    name: string;
    email: string;
    is_active: boolean;
    availability: string;
    max_active_assignments: number;
};

type MemberOption = {
    user_id: number;
    name: string;
    email: string;
};

type ConfirmationDashboardProps = {
    settings: {
        mode: string;
        max_attempts: number;
        expiration_minutes: number;
    };
    canUseSouknetShared: boolean;
    canManageSettings: boolean;
    canAssign: boolean;
    tasks: TaskRow[];
    agents: AgentRow[];
    members: MemberOption[];
};

export default function ConfirmationDashboard({
    settings,
    canUseSouknetShared,
    canManageSettings,
    canAssign,
    tasks,
    agents,
    members,
}: ConfirmationDashboardProps) {
    const settingsForm = useForm({
        mode: settings.mode,
        max_attempts: String(settings.max_attempts),
        expiration_minutes: String(settings.expiration_minutes),
    });

    const enrollForm = useForm({
        user_id: members[0] ? String(members[0].user_id) : '',
        max_active_assignments: '3',
    });

    const handleSaveSettings = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        settingsForm.transform((data) => ({
            mode: data.mode,
            max_attempts: Number(data.max_attempts),
            expiration_minutes: Number(data.expiration_minutes),
        }));
        settingsForm.patch(updateSettings().url, { preserveScroll: true });
    };

    const handleEnrollAgent = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        enrollForm.transform((data) => ({
            user_id: Number(data.user_id),
            max_active_assignments: Number(data.max_active_assignments),
        }));
        enrollForm.post(enroll().url, { preserveScroll: true });
    };

    const handleDispatch = () => {
        router.post(dispatch().url, {}, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Confirmation Queue" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Confirmation Department"
                    description="Configure order confirmation mode, manage agents, and monitor fair assignment queues."
                    actions={
                        canAssign ? (
                            <Button size="sm" onClick={handleDispatch}>
                                <Play className="me-1.5 size-3.5" />
                                Dispatch Queue Now
                            </Button>
                        ) : null
                    }
                />

                <div className="grid gap-6 lg:grid-cols-2">
                    {canManageSettings && (
                        <form
                            onSubmit={handleSaveSettings}
                            className="space-y-4 rounded border border-border bg-card p-5"
                        >
                            <h2 className="text-sm font-semibold text-foreground">
                                Confirmation Mode & Policy
                            </h2>
                            <div className="grid gap-4 sm:grid-cols-3">
                                <div className="space-y-1.5 sm:col-span-3">
                                    <Label htmlFor="mode">Mode</Label>
                                    <Select
                                        value={settingsForm.data.mode}
                                        onValueChange={(value) =>
                                            settingsForm.setData('mode', value)
                                        }
                                    >
                                        <SelectTrigger id="mode">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">
                                                No Confirmation Required
                                            </SelectItem>
                                            <SelectItem value="merchant">
                                                Merchant-Operated Team
                                            </SelectItem>
                                            <SelectItem
                                                value="souknet_shared"
                                                disabled={!canUseSouknetShared}
                                            >
                                                Souknet Shared Agents
                                                (Fair-Assigned)
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="max_attempts">
                                        Max Attempts
                                    </Label>
                                    <Input
                                        id="max_attempts"
                                        type="number"
                                        min="1"
                                        max="10"
                                        dir="ltr"
                                        value={settingsForm.data.max_attempts}
                                        onChange={(e) =>
                                            settingsForm.setData(
                                                'max_attempts',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="expiration_minutes">
                                        Expiry (min)
                                    </Label>
                                    <Input
                                        id="expiration_minutes"
                                        type="number"
                                        min="5"
                                        max="480"
                                        dir="ltr"
                                        value={
                                            settingsForm.data.expiration_minutes
                                        }
                                        onChange={(e) =>
                                            settingsForm.setData(
                                                'expiration_minutes',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div className="flex items-end">
                                    <Button
                                        type="submit"
                                        disabled={settingsForm.processing}
                                        className="w-full"
                                    >
                                        Save Policy
                                    </Button>
                                </div>
                            </div>
                        </form>
                    )}

                    {canManageSettings && (
                        <div className="space-y-4 rounded border border-border bg-card p-5">
                            <h2 className="text-sm font-semibold text-foreground">
                                Merchant Confirmation Agents ({agents.length})
                            </h2>
                            <form
                                onSubmit={handleEnrollAgent}
                                className="grid gap-3 sm:grid-cols-3"
                            >
                                <div className="sm:col-span-2">
                                    <Select
                                        value={enrollForm.data.user_id}
                                        onValueChange={(value) =>
                                            enrollForm.setData('user_id', value)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select team member" />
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
                                    disabled={
                                        enrollForm.processing ||
                                        members.length === 0
                                    }
                                >
                                    <UserPlus className="me-1.5 size-4" />
                                    Enroll
                                </Button>
                            </form>

                            {agents.length > 0 && (
                                <ul className="divide-y divide-border border-t border-border pt-2 text-sm">
                                    {agents.map((agent) => (
                                        <li
                                            key={agent.ulid}
                                            className="flex items-center justify-between py-2"
                                        >
                                            <div>
                                                <div className="font-medium text-foreground">
                                                    {agent.name}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    Capacity:{' '}
                                                    {
                                                        agent.max_active_assignments
                                                    }
                                                </div>
                                            </div>
                                            <StatusBadge
                                                label={agent.availability}
                                                tone={
                                                    agent.availability ===
                                                    'available'
                                                        ? 'success'
                                                        : 'neutral'
                                                }
                                            />
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}
                </div>

                {tasks.length === 0 ? (
                    <EmptyState
                        icon={PhoneCall}
                        title="Confirmation queue is empty"
                        description="Enable Merchant or Souknet Shared confirmation above; new orders will automatically enter the confirmation queue."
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
                                        Status
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Assigned Agent
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Attempts
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        COD Total
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {tasks.map((task) => (
                                    <tr key={task.ulid}>
                                        <td className="px-4 py-3">
                                            <Link
                                                href={
                                                    showOrder(task.order_ulid)
                                                        .url
                                                }
                                                dir="ltr"
                                                className="font-medium text-primary hover:underline"
                                            >
                                                {task.order_reference}
                                            </Link>
                                            <div className="text-xs text-muted-foreground">
                                                {task.pool_type}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-foreground">
                                                {task.customer_name}
                                            </div>
                                            <div
                                                dir="ltr"
                                                className="text-xs text-muted-foreground tabular-nums"
                                            >
                                                {task.customer_phone}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={task.status}
                                                tone={
                                                    task.status === 'confirmed'
                                                        ? 'success'
                                                        : task.status ===
                                                                'rejected' ||
                                                            task.status ===
                                                                'exhausted'
                                                          ? 'destructive'
                                                          : 'info'
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {task.assigned_agent_name ??
                                                'Unassigned'}
                                        </td>
                                        <td className="px-4 py-3 text-end tabular-nums">
                                            {task.attempt_count}/
                                            {task.max_attempts}
                                        </td>
                                        <td className="px-4 py-3 text-end font-medium">
                                            <MoneyDisplay
                                                amountMinor={task.total_minor}
                                                currency={task.currency_code}
                                            />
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

ConfirmationDashboard.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Confirmation', href: index() },
    ],
};
