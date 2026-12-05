import { Head, useForm } from '@inertiajs/react';
import { Plus, UserRound } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { EmptyState } from '@/components/souknet/empty-state';
import { PageHeader } from '@/components/souknet/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { dashboard } from '@/routes';
import { index, store } from '@/routes/dashboard/customers';

type CustomerRow = {
    ulid: string;
    full_name: string;
    phone: string;
    normalized_phone: string;
    email: string | null;
    wilaya: string | null;
    address_line: string | null;
};

type WilayaOption = {
    id: number;
    label: string;
};

type CustomersIndexProps = {
    customers: CustomerRow[];
    wilayas: WilayaOption[];
    canCreate: boolean;
};

export default function CustomersIndex({
    customers,
    wilayas,
    canCreate,
}: CustomersIndexProps) {
    const form = useForm({
        full_name: '',
        phone: '',
        wilaya_id: '',
        address_line: '',
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            wilaya_id: data.wilaya_id ? Number(data.wilaya_id) : null,
        }));
        form.post(store().url, {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    };

    return (
        <>
            <Head title="Customers" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Customers"
                    description="Organization-isolated customer directory deduplicated by normalized Algerian phone number."
                />

                {canCreate && (
                    <form
                        onSubmit={handleSubmit}
                        className="rounded border border-border bg-card p-5"
                    >
                        <h2 className="text-sm font-semibold text-foreground">
                            Add Customer
                        </h2>
                        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="full_name">Full Name</Label>
                                <Input
                                    id="full_name"
                                    value={form.data.full_name}
                                    onChange={(e) =>
                                        form.setData(
                                            'full_name',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Karim Benali"
                                    required
                                />
                                <InputError message={form.errors.full_name} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="phone">Phone</Label>
                                <Input
                                    id="phone"
                                    dir="ltr"
                                    value={form.data.phone}
                                    onChange={(e) =>
                                        form.setData('phone', e.target.value)
                                    }
                                    placeholder="0550 12 34 56"
                                    required
                                />
                                <InputError message={form.errors.phone} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="wilaya_id">Wilaya</Label>
                                <Select
                                    value={form.data.wilaya_id}
                                    onValueChange={(value) =>
                                        form.setData('wilaya_id', value)
                                    }
                                >
                                    <SelectTrigger id="wilaya_id">
                                        <SelectValue placeholder="Select wilaya" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {wilayas.map((w) => (
                                            <SelectItem
                                                key={w.id}
                                                value={String(w.id)}
                                            >
                                                {w.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex items-end">
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                    className="w-full sm:w-auto"
                                >
                                    <Plus className="me-1.5 size-4" />
                                    Save Customer
                                </Button>
                            </div>
                        </div>
                    </form>
                )}

                {customers.length === 0 ? (
                    <EmptyState
                        icon={UserRound}
                        title="No customers yet"
                        description="Customers are automatically created and deduplicated when orders are placed."
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Name
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Phone
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Wilaya
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Address
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {customers.map((customer) => (
                                    <tr key={customer.ulid}>
                                        <td className="px-4 py-3 font-medium text-foreground">
                                            {customer.full_name}
                                        </td>
                                        <td
                                            dir="ltr"
                                            className="px-4 py-3 text-muted-foreground tabular-nums"
                                        >
                                            {customer.normalized_phone}
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {customer.wilaya ?? '—'}
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {customer.address_line ?? '—'}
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

CustomersIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Customers', href: index() },
    ],
};
