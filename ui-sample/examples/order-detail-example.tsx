import { Clock, Package, Pencil, PhoneCall } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MoneyDisplay } from '../components/money-display';
import { PageHeader } from '../components/page-header';
import { StatusBadge } from '../components/status-badge';

/**
 * Reference Order Detail Pattern:
 * - Quick Call `tel:` CTA + Edit trigger
 * - 5 separated lifecycle cards (Commercial, Confirmation, Fulfillment, Delivery, Payment COD)
 * - 2/3 left column (Line Items + Totals + Operational Timeline) + 1/3 right column (Customer & Delivery Card)
 */
export function OrderDetailExample() {
    return (
        <div className="flex flex-1 flex-col gap-4">
            <PageHeader
                title="ORD-2026-00412"
                description="Source: storefront · Store: Atlas Main"
                actions={
                    <>
                        <Button asChild variant="outline" size="sm">
                            <a href="tel:0550123456">
                                <PhoneCall className="me-1.5 size-4 text-success" />
                                Quick Call
                            </a>
                        </Button>
                        <Button variant="outline" size="sm">
                            <Pencil className="me-1.5 size-4" />
                            Edit Order
                        </Button>
                    </>
                }
            />

            {/* 5 Separated Operational Lifecycles */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {[
                    {
                        label: 'Commercial',
                        value: 'accepted',
                        tone: 'success' as const,
                    },
                    {
                        label: 'Confirmation',
                        value: 'confirmed',
                        tone: 'success' as const,
                    },
                    {
                        label: 'Fulfillment',
                        value: 'preparing',
                        tone: 'info' as const,
                    },
                    {
                        label: 'Delivery',
                        value: 'in_transit',
                        tone: 'info' as const,
                    },
                    {
                        label: 'Payment (COD)',
                        value: 'unpaid',
                        tone: 'warning' as const,
                    },
                ].map((s) => (
                    <div
                        key={s.label}
                        className="rounded border border-border bg-card p-3"
                    >
                        <div className="text-xs text-muted-foreground">
                            {s.label}
                        </div>
                        <div className="mt-1.5">
                            <StatusBadge label={s.value} tone={s.tone} />
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-5 lg:col-span-2">
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Product
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Unit Price
                                    </th>
                                    <th className="px-4 py-3 text-end">Qty</th>
                                    <th className="px-4 py-3 text-end">
                                        Total
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                <tr>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-3">
                                            <div className="flex size-10 items-center justify-center rounded border border-border bg-muted">
                                                <Package className="size-4 text-muted-foreground" />
                                            </div>
                                            <div>
                                                <div className="font-medium text-foreground">
                                                    Atlas Winter Jacket
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    L / Forest · SK-JKT-01
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-end">
                                        <MoneyDisplay amountMinor={350000} />
                                    </td>
                                    <td className="px-4 py-3 text-end tabular-nums">
                                        1
                                    </td>
                                    <td className="px-4 py-3 text-end font-semibold">
                                        <MoneyDisplay amountMinor={350000} />
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                        <div className="space-y-1 border-t border-border bg-secondary/20 p-4 text-sm">
                            <div className="flex justify-between text-muted-foreground">
                                <span>Delivery Fee (Alger — Home)</span>
                                <MoneyDisplay amountMinor={40000} />
                            </div>
                            <div className="flex justify-between border-t border-border pt-2 font-semibold text-foreground">
                                <span>Total COD</span>
                                <MoneyDisplay amountMinor={390000} />
                            </div>
                        </div>
                    </div>

                    <div className="rounded border border-border bg-card p-5">
                        <h2 className="flex items-center gap-2 text-sm font-semibold">
                            <Clock className="size-4 text-muted-foreground" />
                            Operational Timeline
                        </h2>
                        <ol className="mt-4 space-y-3 border-s border-border ps-4 text-sm">
                            <li>
                                <div className="font-medium">
                                    Order confirmed by agent
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    Yacine B. · 2026-12-13 10:15
                                </div>
                            </li>
                        </ol>
                    </div>
                </div>

                <div className="rounded border border-border bg-card p-5 text-sm">
                    <h2 className="font-semibold text-foreground">
                        Customer & Delivery
                    </h2>
                    <dl className="mt-3 space-y-2.5">
                        <div>
                            <dt className="text-xs text-muted-foreground">
                                Name
                            </dt>
                            <dd className="font-medium">Karim Benali</dd>
                        </div>
                        <div>
                            <dt className="text-xs text-muted-foreground">
                                Phone
                            </dt>
                            <dd dir="ltr" className="font-medium tabular-nums">
                                0550 12 34 56
                            </dd>
                        </div>
                        <div>
                            <dt className="text-xs text-muted-foreground">
                                Location
                            </dt>
                            <dd>Alger / Hydra</dd>
                        </div>
                    </dl>
                </div>
            </div>
        </div>
    );
}
