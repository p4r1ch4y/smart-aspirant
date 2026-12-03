'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTracker } from '@/context/TrackerContext';
import { Button, FOCUS_RING, Icon, cx } from '@/design-kit/ui';
import { APP_NAME, PRIMARY_ITEMS, SECONDARY_SECTIONS, isItemActive, type NavItem } from './navConfig';

function SideLink({ item, pathname }: { item: NavItem; pathname: string | null }) {
    const active = isItemActive(pathname, item);
    return (
        <Link
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cx(
                'flex min-h-11 items-center gap-3 rounded-control px-3 text-base transition-colors',
                FOCUS_RING,
                active ? 'bg-primary/15 font-semibold text-primary' : 'font-medium text-text hover:bg-surface-2',
            )}
        >
            <Icon name={item.icon} className="text-2xl" />
            {item.label}
        </Link>
    );
}

/** Desktop navigation (>= 1280 px): 256 px sidebar with brand, primary items, inline More section and footer. */
export function SideNav({ onLogout }: { onLogout: () => void }) {
    const pathname = usePathname();
    const { isSignedIn } = useTracker();

    return (
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-border bg-surface xl:flex">
            <div className="flex items-center gap-3 px-5 py-5">
                <span className="flex size-10 items-center justify-center rounded-control bg-primary text-on-primary">
                    <Icon name="school" className="text-2xl" />
                </span>
                <div className="min-w-0">
                    <p className="truncate text-lg font-bold leading-6">{APP_NAME}</p>
                    <p className="text-xs text-muted">Exam prep</p>
                </div>
            </div>
            <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto px-3 pb-3">
                {PRIMARY_ITEMS.map((item) => (
                    <SideLink key={item.id} item={item} pathname={pathname} />
                ))}
                {SECONDARY_SECTIONS.map((section) => (
                    <div key={section.id} role="group" aria-labelledby={`side-${section.id}`} className="space-y-1">
                        <p
                            id={`side-${section.id}`}
                            className="px-3 pb-1 pt-5 text-xs font-semibold uppercase tracking-wide text-muted"
                        >
                            {section.label}
                        </p>
                        {section.items.map((item) => (
                            <SideLink key={item.id} item={item} pathname={pathname} />
                        ))}
                    </div>
                ))}
            </nav>
            <div className="space-y-2 border-t border-border p-4">
                <p className="text-sm text-muted">{isSignedIn ? 'Signed in, syncing' : 'Data stays on this device'}</p>
                {isSignedIn ? (
                    <Button variant="secondary" icon="logout" onClick={onLogout} className="w-full">
                        Log out
                    </Button>
                ) : null}
            </div>
        </aside>
    );
}
