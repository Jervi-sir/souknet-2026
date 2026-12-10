import type { Page } from '@inertiajs/core';
import { router } from '@inertiajs/react';
import { Check, FileCode2 } from 'lucide-react';
import { useEffect, useState } from 'react';

type DevPageBadgeProps = {
    initialPage?: Page;
};

export function DevPageBadge({ initialPage }: DevPageBadgeProps) {
    const [component, setComponent] = useState<string | null>(
        initialPage?.component ?? null,
    );
    const [isLocal, setIsLocal] = useState<boolean>(
        Boolean(initialPage?.props?.isLocal) || import.meta.env.DEV,
    );
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (component === null) {
            const el = document.getElementById('app');
            const raw = el?.dataset?.page;
            if (raw) {
                try {
                    const parsed = JSON.parse(raw) as Page;
                    setComponent(parsed.component);
                    setIsLocal(
                        Boolean(parsed.props?.isLocal) || import.meta.env.DEV,
                    );
                } catch {
                    // Ignore parse failure
                }
            }
        }

        const removeListener = router.on('navigate', (event) => {
            setComponent(event.detail.page.component);
            setIsLocal(
                Boolean(event.detail.page.props.isLocal) || import.meta.env.DEV,
            );
        });

        return () => {
            removeListener();
        };
    }, [component]);

    if (!isLocal || !component) {
        return null;
    }

    const filePath = `resources/js/pages/${component}.tsx`;

    const handleCopy = () => {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            void navigator.clipboard.writeText(filePath);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
        }
    };

    return (
        <button
            type="button"
            dir="ltr"
            onClick={handleCopy}
            title="Click to copy frontend page path"
            className="fixed bottom-3 left-3 z-50 inline-flex items-center gap-1.5 rounded border border-border bg-card/95 px-2.5 py-1 font-mono text-[11px] text-muted-foreground shadow-sm transition-colors hover:border-primary/50 hover:text-foreground"
        >
            {copied ? (
                <Check className="size-3 text-success" />
            ) : (
                <FileCode2 className="size-3 text-primary" />
            )}
            <span>{copied ? 'Copied!' : filePath}</span>
        </button>
    );
}
