import {
    AlertCircle,
    AlertTriangle,
    CheckCircle2,
    Info,
    Search,
} from 'lucide-react';
import { useState } from 'react';
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
    MessageScroller,
    type ChatMessage,
} from '../components/message-scroller';
import { PageHeader } from '../components/page-header';
import { SettingsCard, SettingsSection } from '../components/settings-layout';

const INITIAL_MESSAGES: ChatMessage[] = [
    {
        id: '1',
        sender: 'system',
        body: 'Order ORD-2026-00412 assigned to Confirmateur',
        timestamp: '10:02',
    },
    {
        id: '2',
        sender: 'incoming',
        author: 'Karim Benali (Customer)',
        body: 'Salam, can we deliver to Hydra Stop Desk instead of home?',
        timestamp: '10:04',
    },
    {
        id: '3',
        sender: 'outgoing',
        author: 'Yacine (Agent)',
        body: 'Wa alaykum salam! Yes, updated to Alger Centre Stop Desk (250 DZD). Total COD is 3,750 DZD.',
        timestamp: '10:05',
        status: 'read',
    },
];

/**
 * Full Interactive Component Showcase for TanStack + shadcn/ui:
 * Inputs, Checkboxes, Toggles/Switches, Select Options, Alerts, Accordion, and Message Scroller.
 */
export function ComponentsShowcaseExample() {
    const [search, setSearch] = useState('');
    const [wilaya, setWilaya] = useState('16');
    const [autoConfirm, setAutoConfirm] = useState(true);
    const [notifySms, setNotifySms] = useState(false);
    const [deliveryMode, setDeliveryMode] = useState('home');
    const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);

    const handleSend = (text: string) => {
        setMessages((prev) => [
            ...prev,
            {
                id: String(Date.now()),
                sender: 'outgoing',
                author: 'You',
                body: text,
                timestamp: new Date().toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                }),
                status: 'sent',
            },
        ]);
    };

    return (
        <div className="flex flex-1 flex-col gap-5">
            <PageHeader
                title="UI Component Showcase"
                description="Inputs, checkboxes, toggles, select options, alerts, accordion, and message scroller."
            />

            <SettingsCard>
                {/* Inputs & Select Options */}
                <SettingsSection
                    title="Inputs & Select Options"
                    description="Standard text inputs, search with leading icon, validation error state, and grouped Select."
                >
                    <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="sc-search">Search Input</Label>
                            <div className="relative">
                                <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    id="sc-search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search orders or SKU..."
                                    className="ps-9"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="sc-wilaya">Select Options</Label>
                            <Select value={wilaya} onValueChange={setWilaya}>
                                <SelectTrigger id="sc-wilaya">
                                    <SelectValue placeholder="Choose wilaya" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        <SelectLabel>Popular</SelectLabel>
                                        <SelectItem value="16">
                                            16 - Alger
                                        </SelectItem>
                                        <SelectItem value="31">
                                            31 - Oran
                                        </SelectItem>
                                        <SelectItem value="25">
                                            25 - Constantine
                                        </SelectItem>
                                    </SelectGroup>
                                    <SelectGroup>
                                        <SelectLabel>Other</SelectLabel>
                                        <SelectItem value="09">
                                            09 - Blida
                                        </SelectItem>
                                        <SelectItem value="19">
                                            19 - Sétif
                                        </SelectItem>
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="sc-error">Error State</Label>
                            <Input
                                id="sc-error"
                                dir="ltr"
                                defaultValue="0550"
                                aria-invalid="true"
                                className="border-destructive"
                            />
                            <p className="text-xs text-destructive">
                                Phone number must be at least 10 digits.
                            </p>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="sc-disabled">Disabled Input</Label>
                            <Input
                                id="sc-disabled"
                                value="DZD (Locked)"
                                disabled
                            />
                        </div>
                    </div>
                </SettingsSection>

                {/* Checkbox, Switch & Toggle Group */}
                <SettingsSection
                    title="Checkbox & Toggles"
                    description="Checkboxes for multi-select options, Switch for boolean settings, and ToggleGroup for segmented modes."
                >
                    <div className="max-w-2xl space-y-4">
                        <div className="space-y-2.5">
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id="cb-confirm"
                                    checked={autoConfirm}
                                    onCheckedChange={(v) =>
                                        setAutoConfirm(Boolean(v))
                                    }
                                />
                                <Label
                                    htmlFor="cb-confirm"
                                    className="text-xs font-normal"
                                >
                                    Auto-enqueue new COD orders for confirmation
                                </Label>
                            </div>
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id="cb-sms"
                                    checked={notifySms}
                                    onCheckedChange={(v) =>
                                        setNotifySms(Boolean(v))
                                    }
                                />
                                <Label
                                    htmlFor="cb-sms"
                                    className="text-xs font-normal"
                                >
                                    Send SMS tracking link on dispatch
                                </Label>
                            </div>
                        </div>

                        <div className="flex items-center justify-between rounded border border-border bg-secondary/20 px-3.5 py-2.5">
                            <div>
                                <div className="text-xs font-medium text-foreground">
                                    Accept COD Orders
                                </div>
                                <div className="text-[11px] text-muted-foreground">
                                    Toggle storefront checkout availability
                                </div>
                            </div>
                            <Switch
                                checked={autoConfirm}
                                onCheckedChange={setAutoConfirm}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-xs">
                                Delivery Mode (ToggleGroup)
                            </Label>
                            <div>
                                <ToggleGroup
                                    type="single"
                                    variant="outline"
                                    value={deliveryMode}
                                    onValueChange={(v) => {
                                        if (v) setDeliveryMode(v);
                                    }}
                                >
                                    <ToggleGroupItem value="home">
                                        Home Delivery
                                    </ToggleGroupItem>
                                    <ToggleGroupItem value="desk">
                                        Stop Desk
                                    </ToggleGroupItem>
                                    <ToggleGroupItem value="pickup">
                                        Store Pickup
                                    </ToggleGroupItem>
                                </ToggleGroup>
                            </div>
                        </div>
                    </div>
                </SettingsSection>

                {/* Alerts */}
                <SettingsSection
                    title="Alerts"
                    description="Contextual feedback banners for info, success, warning, and destructive errors."
                >
                    <div className="max-w-2xl space-y-3">
                        <Alert className="border-info/30 bg-info/10 text-info">
                            <Info className="size-4" />
                            <AlertTitle>Webhook Ready</AlertTitle>
                            <AlertDescription>
                                Copy your endpoint and secret to start syncing
                                external orders.
                            </AlertDescription>
                        </Alert>

                        <Alert className="border-success/30 bg-success/10 text-success">
                            <CheckCircle2 className="size-4" />
                            <AlertTitle>Sync Completed</AlertTitle>
                            <AlertDescription>
                                24 orders imported and 0 duplicates skipped.
                            </AlertDescription>
                        </Alert>

                        <Alert className="border-warning/30 bg-warning/10 text-warning">
                            <AlertTriangle className="size-4" />
                            <AlertTitle>Low Stock Warning</AlertTitle>
                            <AlertDescription>
                                3 variants have fewer than 5 available units
                                remaining.
                            </AlertDescription>
                        </Alert>

                        <Alert variant="destructive">
                            <AlertCircle className="size-4" />
                            <AlertTitle>Carrier Sync Failed</AlertTitle>
                            <AlertDescription>
                                Carrier API returned HTTP 401. Check your
                                encrypted credentials.
                            </AlertDescription>
                        </Alert>
                    </div>
                </SettingsSection>

                {/* Accordion */}
                <SettingsSection
                    title="Accordion"
                    description="Expandable sections for FAQs, shipping rules, or grouped records."
                >
                    <Accordion
                        type="single"
                        collapsible
                        defaultValue="item-1"
                        className="max-w-2xl rounded border border-border px-4"
                    >
                        <AccordionItem value="item-1">
                            <AccordionTrigger className="text-xs font-semibold">
                                How does stock reservation work?
                            </AccordionTrigger>
                            <AccordionContent className="text-xs text-muted-foreground">
                                Stock is atomically reserved when an order is
                                placed, released if cancelled pre-dispatch, and
                                consumed when marked dispatched.
                            </AccordionContent>
                        </AccordionItem>
                        <AccordionItem value="item-2">
                            <AccordionTrigger className="text-xs font-semibold">
                                Can I connect multiple delivery carriers?
                            </AccordionTrigger>
                            <AccordionContent className="text-xs text-muted-foreground">
                                Yes — connect Yalidine, ZR Express, or use
                                self-delivery independently per store.
                            </AccordionContent>
                        </AccordionItem>
                    </Accordion>
                </SettingsSection>

                {/* Message & Message Scroller */}
                <SettingsSection
                    title="Message & Message Scroller"
                    description="Scrollable conversation thread with incoming/outgoing/system bubbles, jump-to-latest pill, and composer."
                >
                    <MessageScroller
                        messages={messages}
                        onSend={handleSend}
                        className="max-w-2xl"
                    />
                </SettingsSection>
            </SettingsCard>
        </div>
    );
}
