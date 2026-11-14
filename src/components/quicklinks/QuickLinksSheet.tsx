'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useActiveTarget } from '@/db';
import { Button, EmptyState, Icon, Sheet, cx } from '@/design-kit/ui';
import { FAMILY_LABELS } from '@/data/exams/catalog';
import {
    MAX_PINNED,
    byCategory,
    getResources,
    officialForFamily,
    officialLinksForPack,
    popularForFamily,
    resolvePinned,
    searchResources,
} from '@/data/resources';
import { LinkRow, ResourceRow } from './ResourceRow';
import { usePinnedResources } from './usePinnedResources';

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="mt-4 first:mt-0">
            <h3 className="px-3 pb-1 text-sm font-semibold uppercase tracking-wide text-muted">{title}</h3>
            <div className="flex flex-col">{children}</div>
        </section>
    );
}

export function QuickLinksSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
    return (
        <Sheet open={open} onClose={onClose} title="Quick links">
            <QuickLinksBody onClose={onClose} />
        </Sheet>
    );
}

function QuickLinksBody({ onClose }: { onClose: () => void }) {
    const { pack } = useActiveTarget();
    const { pinned, isPinned, toggle } = usePinnedResources();
    const [query, setQuery] = useState('');
    const [limitHit, setLimitHit] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        // Do not raise the on-screen keyboard on touch devices.
        if (typeof window === 'undefined' || !window.matchMedia('(pointer: fine)').matches) return;
        const t = window.setTimeout(() => inputRef.current?.focus(), 30);
        return () => window.clearTimeout(t);
    }, []);

    const all = getResources();
    const family = pack?.family ?? null;
    const sections = useMemo(() => {
        const pinnedList = resolvePinned(all, pinned);
        const official = officialForFamily(all, family);
        const shown = new Set(official.map(r => r.id));
        const popular = popularForFamily(all, family, 8, shown);
        return {
            pinnedList,
            official,
            popular,
            ai: byCategory(all, 'ai-tools'),
            officialLinks: officialLinksForPack(pack, official),
        };
    }, [all, pinned, family, pack]);

    const onTogglePin = (id: string) => {
        setLimitHit(!toggle(id));
    };
    const row = (r: (typeof all)[number]) => (
        <ResourceRow key={r.id} resource={r} pinned={isPinned(r.id)} onTogglePin={onTogglePin} />
    );

    const q = query.trim();
    const results = q ? searchResources(all, q) : [];
    const examName = pack?.shortName;
    const familyLabel = family ? FAMILY_LABELS[family] : null;

    return (
        <div>
            <label className="relative block">
                <span className="sr-only">Search resources</span>
                <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl text-muted" />
                <input
                    ref={inputRef}
                    type="search"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder="Search title, publisher or topic"
                    autoComplete="off"
                    className={cx(
                        'min-h-11 w-full rounded-control border border-border bg-surface pl-10 pr-3 text-base text-text placeholder:text-muted',
                        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                    )}
                />
            </label>

            {limitHit ? (
                <p role="status" className="mt-2 text-sm text-muted">
                    You can pin up to {MAX_PINNED}. Unpin one first.
                </p>
            ) : null}

            <div className="mt-4">
                {q ? (
                    results.length ? (
                        <Section title={`Results (${results.length})`}>{results.map(row)}</Section>
                    ) : (
                        <EmptyState icon="search_off" message={`No resources match "${q}".`} />
                    )
                ) : (
                    <>
                        {sections.pinnedList.length ? <Section title="Pinned">{sections.pinnedList.map(row)}</Section> : null}
                        {sections.officialLinks.length || sections.official.length ? (
                            <Section title={`Official for ${examName ?? familyLabel ?? 'your exam'}`}>
                                {sections.officialLinks.map(l => (
                                    <div key={l.url} className="flex items-center gap-1">
                                        <LinkRow href={l.url} icon="account_balance" title={l.title} subtitle="Exam body" />
                                    </div>
                                ))}
                                {sections.official.map(row)}
                            </Section>
                        ) : null}
                        {sections.popular.length ? (
                            <Section title={`Popular for ${familyLabel ?? 'all exams'}`}>{sections.popular.map(row)}</Section>
                        ) : null}
                        {sections.ai.length ? <Section title="Study with AI">{sections.ai.map(row)}</Section> : null}
                    </>
                )}
            </div>

            <div className="mt-4 border-t border-border pt-4">
                <Button href="/resources" variant="secondary" icon="folder_open" className="w-full" onClick={onClose}>
                    All resources
                </Button>
            </div>
        </div>
    );
}
