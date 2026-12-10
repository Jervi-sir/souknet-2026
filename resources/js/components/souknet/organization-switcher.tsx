import { Link, router, usePage } from '@inertiajs/react';
import { Building2, Check, ChevronsUpDown, Plus, Settings } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarMenuButton } from '@/components/ui/sidebar';
import { onboarding, switchMethod } from '@/routes/organizations';
import { edit as settingsEdit } from '@/routes/organizations/settings';

export function OrganizationSwitcher() {
    const { tenancy } = usePage().props;
    const current = tenancy.currentOrganization;
    const organizations = tenancy.organizations;

    const handleSwitch = (ulid: string) => {
        if (current?.ulid === ulid) {
            return;
        }

        router.post(
            switchMethod().url,
            { organization_ulid: ulid },
            { preserveScroll: true },
        );
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                    size="lg"
                    className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                    <div className="flex aspect-square size-8 items-center justify-center rounded bg-sidebar-primary text-sidebar-primary-foreground">
                        <Building2 className="size-4" aria-hidden="true" />
                    </div>
                    <div className="grid flex-1 text-start text-sm leading-tight">
                        <span className="truncate font-semibold">
                            {current ? current.name : 'No Organization'}
                        </span>
                        <span className="truncate text-xs text-muted-foreground">
                            {current?.role_label ?? 'Create workspace'}
                        </span>
                    </div>
                    <ChevronsUpDown className="ms-auto size-4 text-muted-foreground" />
                </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                className="w-60 rounded border border-border"
                align="start"
                sideOffset={4}
            >
                <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                    Organizations
                </DropdownMenuLabel>
                {organizations.length === 0 ? (
                    <DropdownMenuItem disabled className="text-xs">
                        No organizations yet
                    </DropdownMenuItem>
                ) : (
                    organizations.map((org) => (
                        <DropdownMenuItem
                            key={org.ulid}
                            onClick={() => handleSwitch(org.ulid)}
                            className="flex items-center justify-between gap-2"
                        >
                            <div className="min-w-0">
                                <div className="truncate text-sm font-medium">
                                    {org.name}
                                </div>
                                <div className="truncate text-xs text-muted-foreground">
                                    {org.role_label}
                                </div>
                            </div>
                            {current?.ulid === org.ulid && (
                                <Check className="size-4 shrink-0 text-primary" />
                            )}
                        </DropdownMenuItem>
                    ))
                )}
                <DropdownMenuSeparator />
                {current && (
                    <DropdownMenuItem asChild>
                        <Link
                            href={settingsEdit().url}
                            className="flex items-center gap-2 font-medium"
                        >
                            <Settings className="size-4" />
                            <span>Organization Settings</span>
                        </Link>
                    </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild>
                    <Link
                        href={onboarding().url}
                        className="flex items-center gap-2 font-medium"
                    >
                        <Plus className="size-4" />
                        <span>New Organization</span>
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
