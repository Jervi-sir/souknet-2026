import { Link } from '@inertiajs/react';
import { Building2, Store } from 'lucide-react';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { edit as settingsEdit } from '@/routes/organizations/settings';

type WorkspaceModeSwitchProps = {
    mode: 'store' | 'organization';
};

export function WorkspaceModeSwitch({ mode }: WorkspaceModeSwitchProps) {
    return (
        <div
            role="tablist"
            aria-label="Workspace View"
            className="grid grid-cols-2 gap-1 rounded-md border border-sidebar-border bg-sidebar-accent/40 p-0.5 text-xs"
        >
            <Link
                href={dashboard().url}
                role="tab"
                aria-selected={mode === 'store'}
                className={cn(
                    'flex items-center justify-center gap-1.5 rounded px-2 py-1.5 font-medium transition-colors',
                    mode === 'store'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                )}
            >
                <Store className="size-3.5" />
                <span>Store View</span>
            </Link>
            <Link
                href={settingsEdit().url}
                role="tab"
                aria-selected={mode === 'organization'}
                className={cn(
                    'flex items-center justify-center gap-1.5 rounded px-2 py-1.5 font-medium transition-colors',
                    mode === 'organization'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                )}
            >
                <Building2 className="size-3.5" />
                <span>Organization</span>
            </Link>
        </div>
    );
}
