'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FOCUS_RING, Icon, cx } from '@/design-kit/ui';
import { EMPHASISED_TAB_ID, TAB_ITEMS, isItemActive } from './navConfig';

const TAB_CLASS = 'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-xs font-medium transition-colors';

/**
 * Phone navigation (< 640 px): Today, Syllabus, Focus, Explore, Saved. Focus sits in the centre,
 * the easiest spot for either thumb, as a larger filled button. Everything else is one tap away
 * on Explore. Height is --bottom-nav-h (set on the shell); the safe-area inset is added as padding.
 */
export function BottomTabBar() {
    const pathname = usePathname();

    return (
        <nav
            aria-label="Main"
            className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] sm:hidden"
        >
            {TAB_ITEMS.map((item) => {
                const active = isItemActive(pathname, item);
                if (item.id === EMPHASISED_TAB_ID) {
                    return (
                        <Link
                            key={item.id}
                            href={item.href}
                            aria-current={active ? 'page' : undefined}
                            data-emphasised="true"
                            className={cx(TAB_CLASS, FOCUS_RING, 'rounded-full', active ? 'text-primary' : 'text-text')}
                        >
                            <span
                                aria-hidden="true"
                                className={cx(
                                    '-mt-5 flex size-12 items-center justify-center rounded-full bg-primary text-on-primary shadow-float ring-4 ring-surface',
                                    active && 'ring-primary/30',
                                )}
                            >
                                <Icon name={item.icon} className="text-[28px]" />
                            </span>
                            <span className="font-semibold">{item.label}</span>
                        </Link>
                    );
                }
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
        </nav>
    );
}
