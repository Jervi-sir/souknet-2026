import { Head, Link } from '@inertiajs/react';
import { ScrollText } from 'lucide-react';
import { EmptyState } from '@/components/souknet/empty-state';
import { PageHeader } from '@/components/souknet/page-header';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { overview } from '@/routes/admin';
import { index } from '@/routes/admin/audit-logs';
import { index as businessesIndex } from '@/routes/admin/businesses';
import { index as sharedAgentsIndex } from '@/routes/admin/shared-agents';

type AdminAuditLogsProps = {
    logs: Array<{
        id: number;
        action: string;
        actor_name: string;
        actor_email: string | null;
        organization_name: string | null;
        ip_address: string | null;
        metadata: Record<string, unknown>;
        created_at: string;
    }>;
};

export default function AdminAuditLogs({ logs }: AdminAuditLogsProps) {
    return (
        <>
            <Head title="Audit Logs — Platform Admin" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Security & Governance Audit Logs"
                    description="Immutable append-only record of sensitive organization and platform-admin mutations."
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
                            <Button variant="outline" size="sm" asChild>
                                <Link href={sharedAgentsIndex().url}>
                                    Shared Agents
                                </Link>
                            </Button>
                            <Button variant="secondary" size="sm" asChild>
                                <Link href={index().url}>Audit Logs</Link>
                            </Button>
                        </div>
                    }
                />

                {logs.length === 0 ? (
                    <EmptyState
                        icon={ScrollText}
                        title="No audit logs recorded yet"
                        description="Security and moderation actions will be recorded here automatically."
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Action
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Actor
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Organization
                                    </th>
                                    <th className="px-4 py-3 text-start">IP</th>
                                    <th className="px-4 py-3 text-end">
                                        Timestamp (UTC)
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {logs.map((log) => (
                                    <tr key={log.id}>
                                        <td
                                            dir="ltr"
                                            className="px-4 py-3 font-mono text-xs font-medium text-foreground"
                                        >
                                            {log.action}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="text-foreground">
                                                {log.actor_name}
                                            </div>
                                            {log.actor_email && (
                                                <div
                                                    dir="ltr"
                                                    className="text-xs text-muted-foreground"
                                                >
                                                    {log.actor_email}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {log.organization_name ??
                                                'Platform'}
                                        </td>
                                        <td
                                            dir="ltr"
                                            className="px-4 py-3 text-xs text-muted-foreground tabular-nums"
                                        >
                                            {log.ip_address ?? '—'}
                                        </td>
                                        <td
                                            dir="ltr"
                                            className="px-4 py-3 text-end text-xs text-muted-foreground tabular-nums"
                                        >
                                            {log.created_at}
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

AdminAuditLogs.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Platform Admin', href: overview() },
        { title: 'Audit Logs', href: index() },
    ],
};
