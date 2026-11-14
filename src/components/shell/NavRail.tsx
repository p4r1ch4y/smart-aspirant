'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FOCUS_RING, Icon, cx } from '@/design-kit/ui';
import { RAIL_ITEMS, SECONDARY_ITEMS, isAnyActive, isItemActive } from './navConfig';

const ITEM_CLASS = 'flex min-h-14 w-16 flex-col items-center justify-center gap-0.5 rounded-control text-xs font-medium transition-colors';

/** Tablet and small laptop navigation (640-1279 px): 80 px rail with icon and label. */
export function NavRail({ onMore, moreOpen }: { onMore: () => void; moreOpen: boolean }) {
    const pathname = usePathname();
    const moreActive = isAnyActive(pathname, SECONDARY_ITEMS);

    return (
        <nav
            aria-label="Primary"
            className="fixed inset-y-0 left-0 z-40 hidden w-20 flex-col items-center gap-1 overflow-y-auto border-r border-border bg-surface py-3 sm:flex xl:hidden"
        >
            {RAIL_ITEMS.map((item) => {
                const active = isItemActive(pathname, item);
                return (
                    <Link
                        key={item.id}
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={cx(ITEM_CLASS, FOCUS_RING, active ? 'bg-primary/15 text-primary' : 'text-muted hover:bg-surface-2 hover:text-text')}
                    >
                        <Icon name={item.icon} className="text-2xl" />
                        {item.label}
                    </Link>
                );
            })}
            <div role="separator" className="my-2 h-px w-10 bg-border" />
            <button
                type="button"
                onClick={onMore}
                aria-haspopup="dialog"
                aria-expanded={moreOpen}
                className={cx(ITEM_CLASS, FOCUS_RING, moreActive ? 'bg-primary/15 text-primary' : 'text-muted hover:bg-surface-2 hover:text-text')}
            >
                <Icon name="menu" className="text-2xl" />
                More
            </button>
        </nav>
    );
}
