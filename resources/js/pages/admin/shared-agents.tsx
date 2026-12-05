import { Head, Link, router, useForm } from '@inertiajs/react';
import { Headset, Play, Power, UserPlus } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { EmptyState } from '@/components/souknet/empty-state';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dashboard } from '@/routes';
import { overview } from '@/routes/admin';
import { index as auditLogsIndex } from '@/routes/admin/audit-logs';
import { index as businessesIndex } from '@/routes/admin/businesses';
import {
    dispatch,
    index,
    store,
    toggleActive,
} from '@/routes/admin/shared-agents';

type AdminSharedAgentsProps = {
    agents: Array<{
        ulid: string;
        name: string;
        email: string;
        departments: string[];
        is_active: boolean;
        availability: string;
        max_active_assignments: number;
    }>;
};

export default function AdminSharedAgents({ agents }: AdminSharedAgentsProps) {
    const form = useForm({
        email: '',
        departments: ['confirmation', 'followup'],
        max_active_assignments: '3',
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.transform((data) => ({
            email: data.email,
            departments: data.departments,
            max_active_assignments: Number(data.max_active_assignments),
        }));
        form.post(store().url, {
            preserveScroll: true,
            onSuccess: () => form.reset('email'),
        });
    };

    return (
        <>
            <Head title="Shared Agents — Platform Admin" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Souknet Global Shared Agents"
                    description="Manage platform-operated confirmation & follow-up agents serving organizations via fair round-robin."
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link href={overview().url}>Overview</Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                                <Link href={businessesIndex().url}>
                                    Business Moderation
                                </Link>
                            </Button>
                            <Button variant="secondary" size="sm" asChild>
                                <Link href={index().url}>Shared Agents</Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                                <Link href={auditLogsIndex().url}>
                                    Audit Logs
                                </Link>
                            </Button>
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
                                Dispatch Shared Queues
                            </Button>
                        </div>
                    }
                />

                <form
                    onSubmit={handleSubmit}
                    className="grid gap-4 rounded border border-border bg-card p-5 sm:grid-cols-4"
                >
                    <div className="space-y-1.5 sm:col-span-2">
                        <Label htmlFor="email">User Email</Label>
                        <Input
                            id="email"
                            type="email"
                            dir="ltr"
                            value={form.data.email}
                            onChange={(e) =>
                                form.setData('email', e.target.value)
                            }
                            placeholder="agent@souknet.dz"
                            required
                        />
                        <InputError message={form.errors.email} />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="max_active_assignments">
                            Max Concurrent Tasks
                        </Label>
                        <Input
                            id="max_active_assignments"
                            type="number"
                            min="1"
                            max="20"
                            dir="ltr"
                            value={form.data.max_active_assignments}
                            onChange={(e) =>
                                form.setData(
                                    'max_active_assignments',
                                    e.target.value,
                                )
                            }
                        />
                    </div>
                    <div className="flex items-end">
                        <Button
                            type="submit"
                            disabled={form.processing}
                            className="w-full"
                        >
                            <UserPlus className="me-1.5 size-4" />
                            Enroll Shared Agent
                        </Button>
                    </div>
                </form>

                {agents.length === 0 ? (
                    <EmptyState
                        icon={Headset}
                        title="No global shared agents yet"
                        description="Enroll platform operators above to process Confirmation and Follow-Up tasks for participating merchants."
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Agent
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Departments
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Availability
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Account Status
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Action
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {agents.map((agent) => (
                                    <tr key={agent.ulid}>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-foreground">
                                                {agent.name}
                                            </div>
                                            <div
                                                dir="ltr"
                                                className="text-xs text-muted-foreground"
                                            >
                                                {agent.email}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-muted-foreground">
                                            {agent.departments.join(', ')}
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={agent.availability}
                                                tone={
                                                    agent.availability ===
                                                    'available'
                                                        ? 'success'
                                                        : 'neutral'
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={
                                                    agent.is_active
                                                        ? 'Active'
                                                        : 'Disabled'
                                                }
                                                tone={
                                                    agent.is_active
                                                        ? 'info'
                                                        : 'destructive'
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-end">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    router.patch(
                                                        toggleActive(agent.ulid)
                                                            .url,
                                                        {},
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            >
                                                <Power className="me-1.5 size-3.5" />
                                                {agent.is_active
                                                    ? 'Deactivate'
                                                    : 'Activate'}
                                            </Button>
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

AdminSharedAgents.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Platform Admin', href: overview() },
        { title: 'Shared Agents', href: index() },
    ],
};
