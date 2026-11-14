'use client';

import type { ReactNode } from 'react';
import { FOCUS_RING, Icon, IconButton, cx } from '@/design-kit/ui';
import type { Resource } from '@/data/resources';

export const KIND_ICON: Record<Resource['kind'], string> = {
    website: 'public',
    youtube: 'smart_display',
    telegram: 'send',
    pdf: 'picture_as_pdf',
    app: 'apps',
};

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'primary' | 'neutral' }) {
    return (
        <span
            className={cx(
                'inline-flex items-center rounded-full px-2 text-xs font-medium leading-5',
                tone === 'primary' ? 'bg-primary/15 text-primary' : 'border border-border bg-surface-2 text-muted',
            )}
        >
            {children}
        </span>
    );
}

interface LinkBodyProps {
    icon: string;
    title: string;
    subtitle?: string;
    badges?: ReactNode;
    description?: string;
    note?: string;
}

/** Full-width link content shared by catalog rows and plain official-site rows. */
export function LinkRow({ href, ...body }: LinkBodyProps & { href: string }) {
    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={cx(
                'flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-control px-3 py-2 transition-colors hover:bg-surface-2',
                FOCUS_RING,
            )}
        >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-surface-2 text-primary">
                <Icon name={body.icon} className="text-xl" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-base font-medium leading-6 text-text">{body.title}</span>
                {body.subtitle ? <span className="block truncate text-sm text-muted">{body.subtitle}</span> : null}
                {body.description ? <span className="mt-0.5 block text-sm text-muted">{body.description}</span> : null}
                {body.badges || body.note ? (
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                        {body.badges}
                        {body.note ? <span className="text-xs text-muted">{body.note}</span> : null}
                    </span>
                ) : null}
            </span>
            <Icon name="open_in_new" className="text-xl text-muted" />
            <span className="sr-only">(opens in a new tab)</span>
        </a>
    );
}

export function ResourceBadges({ resource }: { resource: Resource }) {
    const hindi = resource.languages.includes('hi');
    if (!resource.official && !hindi) return null;
    return (
        <>
            {resource.official ? <Badge tone="primary">Official</Badge> : null}
            {hindi ? <Badge>Hindi</Badge> : null}
        </>
    );
}

export function formatVerified(dateKey: string): string {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const [y, m, d] = dateKey.split('-').map(Number);
    if (!y || !m || !d) return dateKey;
    return `${d} ${months[m - 1]} ${y}`;
}

export interface ResourceRowProps {
    resource: Resource;
    pinned: boolean;
    onTogglePin: (id: string) => void;
    /** Page layout: description and verified date. The sheet stays compact. */
    detailed?: boolean;
}

export function ResourceRow({ resource: r, pinned, onTogglePin, detailed = false }: ResourceRowProps) {
    const note = [r.freeNote, detailed ? `Verified ${formatVerified(r.verified.on)}` : null]
        .filter(Boolean)
        .join('. ');
    return (
        <div className="flex items-center gap-1">
            <LinkRow
                href={r.url}
                icon={KIND_ICON[r.kind]}
                title={r.title}
                subtitle={r.publisher}
                description={detailed ? r.description : undefined}
                badges={<ResourceBadges resource={r} />}
                note={note || undefined}
            />
            <IconButton
                icon={pinned ? 'bookmark_added' : 'bookmark_add'}
                aria-label={`${pinned ? 'Unpin' : 'Pin'} ${r.title}`}
                aria-pressed={pinned}
                onClick={() => onTogglePin(r.id)}
                className={pinned ? 'text-primary' : 'text-muted'}
            />
        </div>
    );
}
