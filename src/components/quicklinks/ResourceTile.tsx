import { FOCUS_RING, Icon, cx } from '@/design-kit/ui';
import type { Resource } from '@/data/resources';
import { KIND_ICON } from './ResourceRow';

/** Large tap target for the Today card. Opens the resource in a new tab. */
export function ResourceTile({ resource: r, className }: { resource: Resource; className?: string }) {
    return (
        <a
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            className={cx(
                'flex min-h-20 min-w-0 flex-col justify-between gap-2 rounded-control border border-border bg-surface-2 p-3 transition-colors hover:bg-surface',
                FOCUS_RING,
                className,
            )}
        >
            <span className="flex items-center justify-between gap-2 text-primary">
                <Icon name={KIND_ICON[r.kind]} className="text-2xl" />
                <Icon name="open_in_new" className="text-base text-muted" />
            </span>
            <span className="min-w-0">
                <span className="line-clamp-2 block break-words text-base font-medium leading-6 text-text">{r.title}</span>
                <span className="block truncate text-sm text-muted">{r.publisher}</span>
            </span>
            <span className="sr-only">(opens in a new tab)</span>
        </a>
    );
}
