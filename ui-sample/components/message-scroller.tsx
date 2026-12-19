import { ArrowDown, Check, CheckCheck, Send } from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export type ChatMessage = {
    id: string;
    sender: 'incoming' | 'outgoing' | 'system';
    author?: string;
    body: string;
    timestamp: string;
    status?: 'sent' | 'read';
};

type MessageBubbleProps = {
    message: ChatMessage;
};

export function MessageBubble({ message }: MessageBubbleProps) {
    if (message.sender === 'system') {
        return (
            <div className="my-2 flex justify-center">
                <span className="rounded border border-border bg-secondary px-2.5 py-0.5 text-[11px] text-muted-foreground">
                    {message.body}
                </span>
            </div>
        );
    }

    const isOutgoing = message.sender === 'outgoing';

    return (
        <div
            className={cn(
                'flex flex-col gap-1',
                isOutgoing ? 'items-end' : 'items-start',
            )}
        >
            {message.author && (
                <span className="px-1 text-[11px] font-medium text-muted-foreground">
                    {message.author}
                </span>
            )}
            <div
                className={cn(
                    'max-w-[82%] rounded-lg border px-3 py-2 text-xs leading-relaxed',
                    isOutgoing
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-secondary/60 text-foreground',
                )}
            >
                <p className="whitespace-pre-wrap">{message.body}</p>
                <div
                    className={cn(
                        'mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums',
                        isOutgoing
                            ? 'text-primary-foreground/75'
                            : 'text-muted-foreground',
                    )}
                >
                    <span dir="ltr">{message.timestamp}</span>
                    {isOutgoing &&
                        (message.status === 'read' ? (
                            <CheckCheck className="size-3" />
                        ) : (
                            <Check className="size-3" />
                        ))}
                </div>
            </div>
        </div>
    );
}

type MessageScrollerProps = {
    messages: ChatMessage[];
    onSend?: (text: string) => void;
    placeholder?: string;
    heightClassName?: string;
    className?: string;
};

/**
 * Auto-scrolling message viewport with a "Jump to latest" pill when the user scrolls up,
 * plus an optional bottom message composer.
 */
export function MessageScroller({
    messages,
    onSend,
    placeholder = 'Write a message...',
    heightClassName = 'h-80',
    className,
}: MessageScrollerProps) {
    const scrollRef = useRef<HTMLDivElement | null>(null);
    const [showScrollBottom, setShowScrollBottom] = useState(false);
    const [draft, setDraft] = useState('');

    const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
        const el = scrollRef.current;
        if (!el) return;
        el.scrollTo({ top: el.scrollHeight, behavior });
    };

    useEffect(() => {
        scrollToBottom('auto');
    }, [messages.length]);

    const handleScroll = () => {
        const el = scrollRef.current;
        if (!el) return;
        const distanceFromBottom =
            el.scrollHeight - el.scrollTop - el.clientHeight;
        setShowScrollBottom(distanceFromBottom > 48);
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const text = draft.trim();
        if (!text || !onSend) return;
        onSend(text);
        setDraft('');
    };

    return (
        <div
            className={cn(
                'relative flex flex-col overflow-hidden rounded border border-border bg-card',
                className,
            )}
        >
            <div
                ref={scrollRef}
                onScroll={handleScroll}
                className={cn(
                    'flex flex-col gap-3 overflow-y-auto p-4',
                    heightClassName,
                )}
            >
                {messages.map((msg) => (
                    <MessageBubble key={msg.id} message={msg} />
                ))}
            </div>

            {showScrollBottom && (
                <button
                    type="button"
                    onClick={() => scrollToBottom('smooth')}
                    className="absolute end-4 bottom-16 inline-flex items-center gap-1 rounded-full border border-border bg-card/95 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-sm backdrop-blur hover:bg-accent"
                >
                    <ArrowDown className="size-3" />
                    Latest
                </button>
            )}

            {onSend && (
                <form
                    onSubmit={handleSubmit}
                    className="flex items-center gap-2 border-t border-border bg-secondary/20 p-3"
                >
                    <Input
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder={placeholder}
                        className="h-9 flex-1"
                    />
                    <Button type="submit" size="sm" disabled={!draft.trim()}>
                        <Send className="me-1.5 size-3.5" />
                        Send
                    </Button>
                </form>
            )}
        </div>
    );
}
