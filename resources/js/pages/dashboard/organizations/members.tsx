import { Head, router, useForm } from '@inertiajs/react';
import { Trash2, UserPlus } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { PageHeader } from '@/components/souknet/page-header';
import {
    SettingsCard,
    SettingsSection,
} from '@/components/souknet/settings-layout';
import { StatusBadge } from '@/components/souknet/status-badge';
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
import { destroy, index, store, update } from '@/routes/organizations/members';

type MemberRow = {
    id: number;
    user_id: number;
    name: string;
    email: string;
    role: string;
    role_label: string;
    status: string;
    joined_at: string | null;
    is_owner: boolean;
};

type RoleOption = {
    value: string;
    label: string;
};

type OrganizationMembersProps = {
    members: MemberRow[];
    assignableRoles: RoleOption[];
    canManageMembers: boolean;
};

export default function OrganizationMembers({
    members,
    assignableRoles,
    canManageMembers,
}: OrganizationMembersProps) {
    const addForm = useForm({
        email: '',
        role: assignableRoles[0]?.value ?? 'sales_operator',
    });

    const handleAddMember = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        addForm.post(store().url, {
            preserveScroll: true,
            onSuccess: () => addForm.reset('email'),
        });
    };

    const handleRoleChange = (membershipId: number, role: string) => {
        router.patch(
            update(membershipId).url,
            { role },
            { preserveScroll: true },
        );
    };

    const handleRemove = (membershipId: number) => {
        router.delete(destroy(membershipId).url, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Team Members" />
            <div className="flex flex-1 flex-col gap-3">
                <PageHeader
                    title="Team Members"
                    description="Manage organization access, roles, and operational permissions."
                />

                {canManageMembers && (
                    <SettingsCard
                        onSubmit={handleAddMember}
                        footer={
                            <Button type="submit" disabled={addForm.processing}>
                                <UserPlus className="me-1.5 size-4" />
                                {addForm.processing
                                    ? 'Adding...'
                                    : 'Add Member'}
                            </Button>
                        }
                    >
                        <SettingsSection
                            title="Add Existing User"
                            description="Grant an existing Souknet user access to this organization and assign their operational role."
                        >
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="email">User Email</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        dir="ltr"
                                        value={addForm.data.email}
                                        onChange={(e) =>
                                            addForm.setData(
                                                'email',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="operator@example.com"
                                        required
                                    />
                                    <InputError
                                        message={addForm.errors.email}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="role">Role</Label>
                                    <Select
                                        value={addForm.data.role}
                                        onValueChange={(value) =>
                                            addForm.setData('role', value)
                                        }
                                    >
                                        <SelectTrigger id="role">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {assignableRoles.map((role) => (
                                                <SelectItem
                                                    key={role.value}
                                                    value={role.value}
                                                >
                                                    {role.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError message={addForm.errors.role} />
                                </div>
                            </div>
                        </SettingsSection>
                    </SettingsCard>
                )}

                <div className="overflow-x-auto rounded border border-border bg-card">
                    <table className="w-full border-collapse text-start text-sm">
                        <thead>
                            <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                <th className="px-4 py-3 text-start">Member</th>
                                <th className="px-4 py-3 text-start">Role</th>
                                <th className="px-4 py-3 text-start">Status</th>
                                {canManageMembers && (
                                    <th className="px-4 py-3 text-end">
                                        Actions
                                    </th>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {members.map((member) => (
                                <tr key={member.id}>
                                    <td className="px-4 py-3">
                                        <div className="font-medium text-foreground">
                                            {member.name}
                                        </div>
                                        <div
                                            dir="ltr"
                                            className="text-xs text-muted-foreground"
                                        >
                                            {member.email}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        {canManageMembers &&
                                        !member.is_owner ? (
                                            <Select
                                                value={member.role}
                                                onValueChange={(value) =>
                                                    handleRoleChange(
                                                        member.id,
                                                        value,
                                                    )
                                                }
                                            >
                                                <SelectTrigger className="h-8 w-48">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {assignableRoles.map(
                                                        (role) => (
                                                            <SelectItem
                                                                key={role.value}
                                                                value={
                                                                    role.value
                                                                }
                                                            >
                                                                {role.label}
                                                            </SelectItem>
                                                        ),
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        ) : (
                                            <span className="font-medium text-foreground">
                                                {member.role_label}
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <StatusBadge
                                            label={member.status}
                                            tone={
                                                member.status === 'active'
                                                    ? 'success'
                                                    : 'warning'
                                            }
                                        />
                                    </td>
                                    {canManageMembers && (
                                        <td className="px-4 py-3 text-end">
                                            {!member.is_owner && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        handleRemove(member.id)
                                                    }
                                                    className="text-destructive hover:text-destructive"
                                                    aria-label={`Remove ${member.name}`}
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            )}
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

OrganizationMembers.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Team Members', href: index() },
    ],
};
