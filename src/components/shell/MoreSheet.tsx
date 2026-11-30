'use client';

import { useTracker } from '@/context/TrackerContext';
import { Icon, ListRow, Sheet } from '@/design-kit/ui';
import { PRIMARY_ITEMS, SECONDARY_SECTIONS, isItemActive, type NavItem } from './navConfig';
import { usePathname } from 'next/navigation';

const EXAMS_ITEM = PRIMARY_ITEMS[4];

/** Secondary destinations in labelled sections. On rails (tablet) Exams is already a primary item, so it is omitted there. */
export function MoreSheet({ open, onClose, onLogout }: { open: boolean; onClose: () => void; onLogout: () => void }) {
    const { isSignedIn } = useTracker();
    const pathname = usePathname();

    const row = (item: NavItem) => {
        const active = isItemActive(pathname, item);
        return (
            <ListRow
                key={item.id}
                href={item.href}
                icon={item.icon}
                title={item.label}
                subtitle={item.description}
                trailing={
                    active ? (
                        <>
                            <Icon name="check_circle" className="text-xl text-primary" />
                            <span className="sr-only">Current page</span>
                        </>
                    ) : undefined
                }
            />
        );
    };

    return (
        <Sheet open={open} onClose={onClose} title="More">
            {/* Link clicks bubble here so any navigation closes the sheet. */}
            <div
                className="space-y-4"
                onClick={(e) => {
                    if ((e.target as HTMLElement).closest('a')) onClose();
                }}
            >
                {/* Phones list Exams here; from 640 px it lives in the rail. */}
                <div className="sm:hidden">{row(EXAMS_ITEM)}</div>
                {SECONDARY_SECTIONS.map((section) => (
                    <section key={section.id} aria-labelledby={`more-${section.id}`} className="space-y-1">
                        <h3
                            id={`more-${section.id}`}
                            className="px-3 pt-1 text-xs font-semibold uppercase tracking-wide text-muted"
                        >
                            {section.label}
                        </h3>
                        {section.items.map(row)}
                    </section>
                ))}
                {isSignedIn ? (
                    <ListRow
                        icon="logout"
                        title="Log out"
                        onClick={() => {
                            onClose();
                            onLogout();
                        }}
                    />
                ) : null}
            </div>
        </Sheet>
    );
}
