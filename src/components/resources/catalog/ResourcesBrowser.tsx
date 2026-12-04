'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useTargets } from '@/db';
import { Card, Chip, EmptyState, Icon, ListRow, cx } from '@/design-kit/ui';
import { CATALOG, FAMILY_LABELS } from '@/data/exams/catalog';
import {
    CATEGORY_LABELS,
    MAX_PINNED,
    getResources,
    resourcesForFamilies,
    searchResources,
    type ResourceCategory,
} from '@/data/resources';
import { ResourceRow } from '@/components/quicklinks/ResourceRow';
import { usePinnedResources } from '@/components/quicklinks/usePinnedResources';
import type { ExamFamily } from '@/domain/exam/schema';

type FamilyChoice = 'mine' | 'all' | ExamFamily;

const CATEGORY_ORDER = Object.keys(CATEGORY_LABELS) as ResourceCategory[];
const FAMILY_ORDER = (Object.keys(FAMILY_LABELS) as ExamFamily[]).filter(f => f !== 'custom');

function isFamily(v: string | null): v is ExamFamily {
    return v !== null && (FAMILY_ORDER as string[]).includes(v);
}
function isCategory(v: string | null): v is ResourceCategory {
    return v !== null && (CATEGORY_ORDER as string[]).includes(v);
}

const ROW_SCROLL = 'flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]';

export function ResourcesBrowser() {
    const router = useRouter();
    const params = useSearchParams();
    const targets = useTargets();
    const { pinned, isPinned, toggle } = usePinnedResources();
    const [query, setQuery] = useState('');
    const [limitHit, setLimitHit] = useState(false);

    const familyParam = params.get('family');
    const categoryParam = params.get('category');
    const category: ResourceCategory | null = isCategory(categoryParam) ? categoryParam : null;

    const myFamilies = useMemo(() => {
        const set = new Set<ExamFamily>();
        for (const t of targets ?? []) {
            const entry = CATALOG.find(c => c.id === t.examId);
            if (entry) set.add(entry.family);
        }
        return [...set];
    }, [targets]);
    const hasMine = myFamilies.length > 0;

    const family: FamilyChoice =
        familyParam === 'all' ? 'all' : isFamily(familyParam) ? familyParam : hasMine ? 'mine' : 'all';

    const update = (next: { family?: FamilyChoice; category?: ResourceCategory | null }) => {
        const p = new URLSearchParams(params.toString());
        if (next.family !== undefined) p.set('family', next.family);
        if (next.category !== undefined) {
            if (next.category) p.set('category', next.category);
            else p.delete('category');
        }
        const qs = p.toString();
        router.replace(qs ? `/resources?${qs}` : '/resources', { scroll: false });
    };

    const all = getResources();
    const byFamily = useMemo(() => {
        if (family === 'all') return all;
        return resourcesForFamilies(family === 'mine' ? myFamilies : [family]);
    }, [all, family, myFamilies]);
    const searched = useMemo(() => searchResources(byFamily, query), [byFamily, query]);

    const counts = useMemo(() => {
        const c = new Map<ResourceCategory, number>();
        for (const r of searched) c.set(r.category, (c.get(r.category) ?? 0) + 1);
        return c;
    }, [searched]);

    const groups = CATEGORY_ORDER.filter(c => (category ? c === category : true))
        .map(c => ({ category: c, items: searched.filter(r => r.category === c) }))
        .filter(g => g.items.length > 0);

    const onTogglePin = (id: string) => setLimitHit(!toggle(id));

    return (
        <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
                <Card className="p-1 sm:p-1">
                    <ListRow href="/videos?tab=library" icon="video_library" title="My video courses" subtitle="Your own playlists and progress" />
                </Card>
                <Card className="p-1 sm:p-1">
                    <ListRow href="/library" icon="library_books" title="My notes and library" subtitle="Your own notes and files" />
                </Card>
            </div>

            <label className="relative block max-w-xl">
                <span className="sr-only">Search resources</span>
                <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl text-muted" />
                <input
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

            <div role="group" aria-label="Exam family" className={ROW_SCROLL}>
                {hasMine ? (
                    <Chip selected={family === 'mine'} onClick={() => update({ family: 'mine' })}>
                        My exams
                    </Chip>
                ) : null}
                <Chip selected={family === 'all'} onClick={() => update({ family: 'all' })}>
                    All
                </Chip>
                {FAMILY_ORDER.map(f => (
                    <Chip key={f} selected={family === f} onClick={() => update({ family: f })}>
                        {FAMILY_LABELS[f]}
                    </Chip>
                ))}
            </div>

            <div role="group" aria-label="Category" className={ROW_SCROLL}>
                <Chip selected={category === null} onClick={() => update({ category: null })}>
                    {`All categories (${searched.length})`}
                </Chip>
                {CATEGORY_ORDER.filter(c => (counts.get(c) ?? 0) > 0 || c === category).map(c => (
                    <Chip key={c} selected={category === c} onClick={() => update({ category: c })}>
                        {`${CATEGORY_LABELS[c]} (${counts.get(c) ?? 0})`}
                    </Chip>
                ))}
            </div>

            {limitHit ? (
                <p role="status" className="text-sm text-muted">
                    You can pin up to {MAX_PINNED}. Unpin one first.
                </p>
            ) : null}
            <p className="text-sm text-muted" aria-live="polite">
                {pinned.length} pinned. Pinned links show in Quick links and on Today.
            </p>

            {groups.length === 0 ? (
                <EmptyState
                    icon="search_off"
                    message="No resources match. Try another word, family or category."
                    action={{
                        label: 'Clear filters',
                        onClick: () => {
                            setQuery('');
                            router.replace('/resources?family=all', { scroll: false });
                        },
                    }}
                />
            ) : (
                groups.map(g => (
                    <section key={g.category} aria-labelledby={`cat-${g.category}`}>
                        <h2 id={`cat-${g.category}`} className="mb-2 text-xl font-bold leading-7">
                            {CATEGORY_LABELS[g.category]}
                        </h2>
                        <Card className="p-1 sm:p-2">
                            <ul className="divide-y divide-border">
                                {g.items.map(r => (
                                    <li key={r.id} className="py-1">
                                        <ResourceRow resource={r} pinned={isPinned(r.id)} onTogglePin={onTogglePin} detailed />
                                    </li>
                                ))}
                            </ul>
                        </Card>
                    </section>
                ))
            )}
        </div>
    );
}
