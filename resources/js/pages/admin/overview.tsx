import { Head, Link, router } from '@inertiajs/react';
import { Power, Shield } from 'lucide-react';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { overview } from '@/routes/admin';
import { index as auditLogsIndex } from '@/routes/admin/audit-logs';
import { index as businessesIndex } from '@/routes/admin/businesses';
import { toggleStatus } from '@/routes/admin/organizations';
import { index as sharedAgentsIndex } from '@/routes/admin/shared-agents';

type AdminOverviewProps = {
    metrics: {
        organizations: number;
        users: number;
        published_businesses: number;
        shared_agents: number;
        queued_confirmations: number;
        open_followups: number;
    };
    organizations: Array<{
        ulid: string;
        name: string;
        slug: string;
        owner_name: string;
        owner_email: string;
        members_count: number;
        status: string;
        created_at: string | null;
    }>;
    canManageOrganizations: boolean;
};

export default function AdminOverview({
    metrics,
    organizations,
    canManageOrganizations,
}: AdminOverviewProps) {
    const handleToggle = (ulid: string) => {
        router.patch(toggleStatus(ulid).url, {}, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Platform Administration" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Platform Administration"
                    description="Audited platform-level governance across tenants, public listings, and Souknet shared agent pools."
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Button variant="secondary" size="sm" asChild>
                                <Link href={overview().url}>Overview</Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                                <Link href={businessesIndex().url}>
                                    Business Moderation
                                </Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                                <Link href={sharedAgentsIndex().url}>
                                    Shared Agents
                                </Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                                <Link href={auditLogsIndex().url}>
                                    Audit Logs
                                </Link>
                            </Button>
                        </div>
                    }
                />

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                    {[
                        {
                            label: 'Organizations',
                            value: metrics.organizations,
                        },
                        { label: 'Users', value: metrics.users },
                        {
                            label: 'Directory Listings',
                            value: metrics.published_businesses,
                        },
                        {
                            label: 'Shared Agents',
                            value: metrics.shared_agents,
                        },
                        {
                            label: 'Shared Conf. Queue',
                            value: metrics.queued_confirmations,
                        },
                        {
                            label: 'Shared Follow-Ups',
                            value: metrics.open_followups,
                        },
                    ].map((stat) => (
                        <div
                            key={stat.label}
                            className="rounded border border-border bg-card p-4"
                        >
                            <div className="text-xs text-muted-foreground">
                                {stat.label}
                            </div>
                            <div className="mt-1 text-2xl font-semibold text-foreground tabular-nums">
                                {stat.value}
                            </div>
                        </div>
                    ))}
                </div>

                <div className="overflow-x-auto rounded border border-border bg-card">
                    <div className="flex items-center gap-2 border-b border-border px-4 py-3 text-sm font-semibold text-foreground">
                        <Shield className="size-4 text-primary" />
                        Organizations ({organizations.length})
                    </div>
                    <table className="w-full border-collapse text-start text-sm">
                        <thead>
                            <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                <th className="px-4 py-3 text-start">
                                    Organization
                                </th>
                                <th className="px-4 py-3 text-start">Owner</th>
                                <th className="px-4 py-3 text-end">Members</th>
                                <th className="px-4 py-3 text-start">Status</th>
                                {canManageOrganizations && (
                                    <th className="px-4 py-3 text-end">
                                        Action
                                    </th>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {organizations.map((org) => (
                                <tr key={org.ulid}>
                                    <td className="px-4 py-3">
                                        <div className="font-medium text-foreground">
                                            {org.name}
                                        </div>
                                        <div
                                            dir="ltr"
                                            className="text-xs text-muted-foreground"
                                        >
                                            {org.slug}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="text-foreground">
                                            {org.owner_name}
                                        </div>
                                        <div
                                            dir="ltr"
                                            className="text-xs text-muted-foreground"
                                        >
                                            {org.owner_email}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-end tabular-nums">
                                        {org.members_count}
                                    </td>
                                    <td className="px-4 py-3">
                                        <StatusBadge
                                            label={org.status}
                                            tone={
                                                org.status === 'active'
                                                    ? 'success'
                                                    : 'destructive'
                                            }
                                        />
                                    </td>
                                    {canManageOrganizations && (
                                        <td className="px-4 py-3 text-end">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    handleToggle(org.ulid)
                                                }
                                            >
                                                <Power className="me-1.5 size-3.5" />
                                                {org.status === 'active'
                                                    ? 'Suspend'
                                                    : 'Activate'}
                                            </Button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
}

AdminOverview.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Platform Admin', href: overview() },
    ],
};
