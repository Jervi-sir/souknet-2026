import { Link, router, usePage } from '@inertiajs/react';
import { Bell, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { read, readAll } from '@/routes/notifications';

export function NotificationBell() {
    const { notifications } = usePage().props;
    const unreadCount = notifications?.unread_count ?? 0;
    const items = notifications?.items ?? [];

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="relative size-8"
                    aria-label="Operational notifications"
                >
                    <Bell className="size-4" />
                    {unreadCount > 0 && (
                        <span className="absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-[3px] bg-primary px-1 text-[10px] font-semibold text-primary-foreground tabular-nums">
                            {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
                <div className="flex items-center justify-between px-2 py-1.5">
                    <DropdownMenuLabel className="p-0 text-xs font-semibold">
                        Notifications
                    </DropdownMenuLabel>
                    {unreadCount > 0 && (
                        <button
                            type="button"
                            onClick={() =>
                                router.post(
                                    readAll().url,
                                    {},
                                    { preserveScroll: true },
                                )
                            }
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                            <CheckCheck className="size-3.5" />
                            Mark all read
                        </button>
                    )}
                </div>
                <DropdownMenuSeparator />

                {items.length === 0 ? (
                    <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                        No operational alerts yet.
                    </div>
                ) : (
                    <div className="max-h-80 overflow-y-auto">
                        {items.map((item) => (
                            <DropdownMenuItem
                                key={item.id}
                                asChild
                                className="flex flex-col items-start gap-1 py-2.5"
                            >
                                {item.action_url ? (
                                    <Link
                                        href={item.action_url}
                                        onClick={() => {
                                            if (item.read_at === null) {
                                                router.post(
                                                    read(item.id).url,
                                                    {},
                                                    { preserveScroll: true },
                                                );
                                            }
                                        }}
                                        className="w-full cursor-pointer"
                                    >
                                        <div className="flex w-full items-center justify-between gap-2">
                                            <span
                                                className={
                                                    item.read_at === null
                                                        ? 'text-xs font-semibold text-foreground'
                                                        : 'text-xs font-medium text-muted-foreground'
                                                }
                                            >
                                                {item.title}
                                            </span>
                                            {item.read_at === null && (
                                                <span className="size-1.5 shrink-0 rounded-full bg-primary" />
                                            )}
                                        </div>
                                        <p className="line-clamp-2 text-xs text-muted-foreground">
                                            {item.message}
                                        </p>
                                        {item.created_at && (
                                            <span className="text-[11px] text-muted-foreground">
                                                {item.created_at}
                                            </span>
                                        )}
                                    </Link>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (item.read_at === null) {
                                                router.post(
                                                    read(item.id).url,
                                                    {},
                                                    { preserveScroll: true },
                                                );
                                            }
                                        }}
                                        className="w-full text-start"
                                    >
                                        <div className="text-xs font-medium text-foreground">
                                            {item.title}
                                        </div>
                                        <p className="line-clamp-2 text-xs text-muted-foreground">
                                            {item.message}
                                        </p>
                                    </button>
                                )}
                            </DropdownMenuItem>
                        ))}
                    </div>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
