'use client';

import { useId, useState } from 'react';
import { usePathname } from 'next/navigation';
import { FOCUS_RING, Icon, ListRow, Sheet, cx } from '@/design-kit/ui';
import { ALL_SECTIONS, filterSections, isItemActive } from './navConfig';

/** Sitemap dialog: every page grouped by section, with a filter so any page is two taps away. */
export function AllPagesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
    return (
        <Sheet open={open} onClose={onClose} title="All pages">
            <AllPagesList onClose={onClose} />
        </Sheet>
    );
}

// Rendered only while the sheet is open, so the search box starts empty every time.
function AllPagesList({ onClose }: { onClose: () => void }) {
    const pathname = usePathname();
    const [query, setQuery] = useState('');
    const baseId = useId();
    const sections = filterSections(ALL_SECTIONS, query);

    return (
        <div className="space-y-4">
            <label className="relative block">
                <span className="sr-only">Search pages</span>
                <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl text-muted" />
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search pages"
                    autoComplete="off"
                    className={cx(
                        'block min-h-11 w-full rounded-control border border-border bg-bg pl-10 pr-3 text-base text-text',
                        FOCUS_RING,
                    )}
                />
            </label>

            <div
                className="space-y-4"
                onClick={(e) => {
                    // Link clicks bubble here so any navigation closes the sheet.
                    if ((e.target as HTMLElement).closest('a')) onClose();
                }}
            >
                {sections.map((section) => (
                    <section key={section.id} aria-labelledby={`${baseId}-${section.id}`} className="space-y-1">
                        <h3
                            id={`${baseId}-${section.id}`}
                            className="px-3 pt-1 text-xs font-semibold uppercase tracking-wide text-muted"
                        >
                            {section.label}
                        </h3>
                        {section.items.map((item) => {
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
                        })}
                    </section>
                ))}
            </div>

            <p role="status" className={cx('px-3 py-6 text-center text-base text-muted', sections.length > 0 && 'sr-only')}>
                {sections.length > 0 ? `${sections.reduce((n, s) => n + s.items.length, 0)} pages shown` : 'No page matches your search.'}
            </p>
        </div>
    );
}
