import {
    CheckCircle2,
    Headset,
    ListChecks,
    PhoneCall,
    Send,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MoneyDisplay } from '../components/money-display';
import { PageHeader } from '../components/page-header';
import { StatusBadge } from '../components/status-badge';

/**
 * Reference Split-Pane Agent Workspace Pattern (Confirmateur / Suivi):
 * - 4-card live stats bar
 * - Left pane (3 cols): Assigned queue list
 * - Right pane (9 cols): Active order card + Call outcome submission form
 */
export function AgentWorkspaceExample() {
    return (
        <div className="flex flex-1 flex-col gap-4">
            <PageHeader
                title="Confirmation Workspace"
                description="Assigned queue (3/10) · Scope: platform_shared"
                actions={<StatusBadge label="available" tone="success" />}
            />

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded border border-border bg-card p-3.5">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Assigned Queue</span>
                        <ListChecks className="size-4" />
                    </div>
                    <div className="mt-1.5 text-xl font-semibold tabular-nums">
                        3 / 10
                    </div>
                </div>
                <div className="rounded border border-border bg-card p-3.5">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Calls Today</span>
                        <PhoneCall className="size-4" />
                    </div>
                    <div className="mt-1.5 text-xl font-semibold tabular-nums">
                        27
                    </div>
                </div>
                <div className="rounded border border-border bg-card p-3.5">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Confirmed Today</span>
                        <CheckCircle2 className="size-4 text-success" />
                    </div>
                    <div className="mt-1.5 text-xl font-semibold tabular-nums">
                        19
                    </div>
                </div>
                <div className="rounded border border-border bg-card p-3.5">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Agent Status</span>
                        <Headset className="size-4" />
                    </div>
                    <div className="mt-1.5">
                        <StatusBadge label="available" tone="success" />
                    </div>
                </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-12">
                <div className="space-y-2 lg:col-span-4">
                    <div className="rounded border border-primary bg-accent/50 p-3">
                        <div className="flex items-center justify-between text-xs font-semibold">
                            <span>ORD-2026-00412</span>
                            <MoneyDisplay amountMinor={390000} />
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                            Karim Benali · Alger
                        </div>
                    </div>
                </div>

                <div className="space-y-4 rounded border border-border bg-card p-5 lg:col-span-8">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-semibold">
                                Karim Benali
                            </h2>
                            <p
                                dir="ltr"
                                className="text-xs text-muted-foreground tabular-nums"
                            >
                                0550 12 34 56 · Alger / Hydra
                            </p>
                        </div>
                        <Button asChild size="sm" variant="outline">
                            <a href="tel:0550123456">
                                <PhoneCall className="me-1.5 size-4 text-success" />
                                Call Customer
                            </a>
                        </Button>
                    </div>

                    <div className="space-y-2 border-t border-border pt-4">
                        <Label htmlFor="agent-notes">Call Notes</Label>
                        <Input
                            id="agent-notes"
                            placeholder="Customer confirmed delivery after 17:00..."
                        />
                        <div className="flex justify-end pt-2">
                            <Button size="sm">
                                <Send className="me-1.5 size-4" />
                                Confirm Order
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
