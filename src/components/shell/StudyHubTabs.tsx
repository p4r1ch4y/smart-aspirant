'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FOCUS_RING, Icon, cx } from '@/design-kit/ui';

const TABS = [
    { href: '/methods', label: 'Methods', icon: 'psychology' },
    { href: '/tips', label: 'Study tips', icon: 'lightbulb' },
] as const;

/** Switches between the two study-advice pages so neither one is a dead end. */
export function StudyHubTabs({ className }: { className?: string }) {
    const pathname = usePathname();

    return (
        <nav
            aria-label="Study advice"
            className={cx('inline-flex gap-1 rounded-control border border-border bg-surface-2 p-1', className)}
        >
            {TABS.map((tab) => {
                const active = pathname === tab.href;
                return (
                    <Link
                        key={tab.href}
                        href={tab.href}
                        aria-current={active ? 'page' : undefined}
                        className={cx(
                            'inline-flex min-h-11 min-w-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition-colors',
                            FOCUS_RING,
                            active ? 'bg-surface text-primary shadow-sm' : 'text-muted hover:text-text',
                        )}
                    >
                        <Icon name={tab.icon} className="text-xl" />
                        {tab.label}
                    </Link>
                );
            })}
        </nav>
    );
}
