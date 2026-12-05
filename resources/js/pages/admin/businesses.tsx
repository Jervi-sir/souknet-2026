import { Head, Link, router } from '@inertiajs/react';
import { BadgeCheck, Building2, ShieldOff } from 'lucide-react';
import { EmptyState } from '@/components/souknet/empty-state';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { overview } from '@/routes/admin';
import { index as auditLogsIndex } from '@/routes/admin/audit-logs';
import { index, verification } from '@/routes/admin/businesses';
import { index as sharedAgentsIndex } from '@/routes/admin/shared-agents';

type AdminBusinessesProps = {
    businesses: Array<{
        slug: string;
        name: string;
        organization_name: string;
        category: string | null;
        wilaya: string | null;
        is_published: boolean;
        verification_status: string;
        is_verified: boolean;
    }>;
};

export default function AdminBusinesses({ businesses }: AdminBusinessesProps) {
    const handleModerate = (
        slug: string,
        nextStatus: string,
        isPublished?: boolean,
    ) => {
        router.patch(
            verification(slug).url,
            {
                verification_status: nextStatus,
                ...(isPublished !== undefined
                    ? { is_published: isPublished }
                    : {}),
            },
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Business Moderation — Platform Admin" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Business Directory Moderation"
                    description="Verify legitimate businesses or revoke/hide violating listings. Every action is written to audit_logs."
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link href={overview().url}>Overview</Link>
                            </Button>
                            <Button variant="secondary" size="sm" asChild>
                                <Link href={index().url}>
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

                {businesses.length === 0 ? (
                    <EmptyState
                        icon={Building2}
                        title="No business profiles submitted yet"
                        description="Published and draft organization business profiles will appear here for moderation."
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Business
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Location / Category
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Visibility
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Verification
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Moderation
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {businesses.map((biz) => (
                                    <tr key={biz.slug}>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-foreground">
                                                {biz.name}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {biz.organization_name}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-muted-foreground">
                                            {[biz.category, biz.wilaya]
                                                .filter(Boolean)
                                                .join(' · ') || '—'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={
                                                    biz.is_published
                                                        ? 'Published'
                                                        : 'Hidden'
                                                }
                                                tone={
                                                    biz.is_published
                                                        ? 'info'
                                                        : 'neutral'
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={biz.verification_status}
                                                tone={
                                                    biz.is_verified
                                                        ? 'success'
                                                        : 'neutral'
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-end">
                                            <div className="inline-flex items-center gap-2">
                                                {biz.is_verified ? (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() =>
                                                            handleModerate(
                                                                biz.slug,
                                                                'unverified',
                                                            )
                                                        }
                                                    >
                                                        <ShieldOff className="me-1.5 size-3.5" />
                                                        Revoke
                                                    </Button>
                                                ) : (
                                                    <Button
                                                        size="sm"
                                                        onClick={() =>
                                                            handleModerate(
                                                                biz.slug,
                                                                'verified',
                                                            )
                                                        }
                                                    >
                                                        <BadgeCheck className="me-1.5 size-3.5" />
                                                        Verify
                                                    </Button>
                                                )}
                                            </div>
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

AdminBusinesses.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Platform Admin', href: overview() },
        { title: 'Business Moderation', href: index() },
    ],
};
