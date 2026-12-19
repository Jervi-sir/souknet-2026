import { AlertTriangle, Power, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SettingsCard, SettingsSection } from '../components/settings-layout';
import { StatusBadge } from '../components/status-badge';

/**
 * Reference Two-Column Settings Page Pattern (`SettingsCard` + `SettingsSection` + Danger Zone).
 */
export function SettingsPageExample() {
    const [name, setName] = useState('Atlas Commerce');
    const [slug, setSlug] = useState('atlas-commerce');
    const [isDisabled, setIsDisabled] = useState(false);

    return (
        <SettingsCard
            title="Store Settings"
            description="Manage store identity, storefront visibility, and lifecycle controls."
            headerAside={
                <StatusBadge
                    label={isDisabled ? 'disabled' : 'active'}
                    tone={isDisabled ? 'neutral' : 'success'}
                />
            }
            onSubmit={(e) => {
                e.preventDefault();
                // Wire to TanStack Form or mutation
            }}
            footer={
                <>
                    <Button type="button" variant="outline">
                        Discard changes
                    </Button>
                    <Button type="submit">
                        <Save className="me-1.5 size-4" />
                        Save changes
                    </Button>
                </>
            }
        >
            <SettingsSection
                title="Store Identity"
                description="Public brand name and URL subdomain used across storefronts."
            >
                <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="example-name">Store Name</Label>
                        <Input
                            id="example-name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="example-slug">Subdomain</Label>
                        <Input
                            id="example-slug"
                            dir="ltr"
                            value={slug}
                            onChange={(e) => setSlug(e.target.value)}
                        />
                    </div>
                </div>
            </SettingsSection>

            <SettingsSection
                title={
                    <span className="flex items-center gap-2 text-destructive">
                        <AlertTriangle className="size-4" />
                        Danger Zone
                    </span>
                }
                description="Disable the store first before permanently deleting it."
            >
                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setIsDisabled((v) => !v)}
                    >
                        <Power className="me-1.5 size-4" />
                        {isDisabled ? 'Enable Store' : 'Disable Store First'}
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={!isDisabled}
                    >
                        <Trash2 className="me-1.5 size-4" />
                        Delete Store
                    </Button>
                </div>
            </SettingsSection>
        </SettingsCard>
    );
}
