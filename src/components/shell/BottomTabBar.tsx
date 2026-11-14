'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FOCUS_RING, Icon, cx } from '@/design-kit/ui';
import { MORE_SHEET_ITEMS, TAB_ITEMS, isAnyActive, isItemActive } from './navConfig';

const TAB_CLASS = 'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-xs font-medium transition-colors';

/** Phone navigation (< 640 px). Height is --bottom-nav-h (set on the shell); the safe-area inset is added as padding. */
export function BottomTabBar({ onMore, moreOpen }: { onMore: () => void; moreOpen: boolean }) {
    const pathname = usePathname();
    const moreActive = isAnyActive(pathname, MORE_SHEET_ITEMS);

    return (
        <nav
            aria-label="Primary"
            className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] sm:hidden"
        >
            {TAB_ITEMS.map((item) => {
                const active = isItemActive(pathname, item);
                return (
                    <Link
                        key={item.id}
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={cx(TAB_CLASS, FOCUS_RING, active ? 'text-primary' : 'text-muted')}
                    >
                        <Icon name={item.icon} className="text-2xl" />
                        {item.label}
                    </Link>
                );
            })}
            <button
                type="button"
                onClick={onMore}
                aria-haspopup="dialog"
                aria-expanded={moreOpen}
                className={cx(TAB_CLASS, FOCUS_RING, moreActive ? 'text-primary' : 'text-muted')}
            >
                <Icon name="menu" className="text-2xl" />
                More
            </button>
        </nav>
    );
}
