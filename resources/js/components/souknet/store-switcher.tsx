import { Link, router, usePage } from '@inertiajs/react';
import { Check, ChevronsUpDown, Plus, Store } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarMenuButton } from '@/components/ui/sidebar';
import {
    create as storesCreate,
    switchMethod as switchStore,
} from '@/routes/dashboard/stores';

export function StoreSwitcher() {
    const { tenancy } = usePage().props;
    const currentOrg = tenancy.currentOrganization;
    const currentStore = tenancy.currentStore;
    const stores = tenancy.stores ?? [];

    if (!currentOrg) {
        return null;
    }

    const handleSwitch = (storeUlid: string) => {
        if (currentStore?.ulid === storeUlid) {
            return;
        }

        router.post(
            switchStore().url,
            { store_ulid: storeUlid },
            { preserveScroll: true },
        );
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                    size="default"
                    className="border border-sidebar-border/70 bg-sidebar-accent/40 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                    <Store
                        className="size-4 shrink-0 text-primary"
                        aria-hidden="true"
                    />
                    <div className="grid flex-1 text-start text-xs leading-tight">
                        <span className="truncate font-semibold text-foreground">
                            {currentStore
                                ? currentStore.name
                                : 'Select a store'}
                        </span>
                        <span
                            dir="ltr"
                            className="truncate text-[11px] text-muted-foreground"
                        >
                            {currentStore
                                ? `/s/${currentStore.subdomain}`
                                : stores.length === 0
                                  ? 'No stores yet'
                                  : `${stores.length} store${stores.length === 1 ? '' : 's'} available`}
                        </span>
                    </div>
                    <ChevronsUpDown className="ms-auto size-3.5 text-muted-foreground" />
                </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                className="w-60 rounded border border-border"
                align="start"
                sideOffset={4}
            >
                <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                    Stores ({currentOrg.name})
                </DropdownMenuLabel>

                {stores.length === 0 ? (
                    <DropdownMenuItem disabled className="text-xs">
                        No stores created yet
                    </DropdownMenuItem>
                ) : (
                    stores.map((store) => (
                        <DropdownMenuItem
                            key={store.ulid}
                            onClick={() => handleSwitch(store.ulid)}
                            className="flex items-center justify-between gap-2"
                        >
                            <div className="min-w-0">
                                <div className="truncate text-sm font-medium">
                                    {store.name}
                                </div>
                                <div
                                    dir="ltr"
                                    className="truncate text-xs text-muted-foreground"
                                >
                                    /s/{store.subdomain}
                                </div>
                            </div>
                            {currentStore?.ulid === store.ulid && (
                                <Check className="size-4 shrink-0 text-primary" />
                            )}
                        </DropdownMenuItem>
                    ))
                )}

                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link
                        href={storesCreate().url}
                        className="flex items-center gap-2 font-medium"
                    >
                        <Plus className="size-4" />
                        <span>Add New Store</span>
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
