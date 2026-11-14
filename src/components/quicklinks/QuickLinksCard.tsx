'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useActiveTarget } from '@/db';
import { Card, CardHeader, FOCUS_RING, cx } from '@/design-kit/ui';
import { byCategory, getResources, popularForFamily, resolvePinned } from '@/data/resources';
import { ResourceTile } from './ResourceTile';
import { usePinnedResources } from './usePinnedResources';

const GRID = 'grid grid-cols-2 gap-2 @sm:grid-cols-3';

export function QuickLinksCard() {
    const { pack } = useActiveTarget();
    const { pinned } = usePinnedResources();
    const family = pack?.family ?? null;

    const { main, ai, usingPinned } = useMemo(() => {
        const all = getResources();
        const pinnedList = resolvePinned(all, pinned).filter(r => r.category !== 'ai-tools');
        return {
            main: pinnedList.length ? pinnedList : popularForFamily(all, family, 6),
            ai: byCategory(all, 'ai-tools'),
            usingPinned: pinnedList.length > 0,
        };
    }, [pinned, family]);

    return (
        <Card className="@container">
            <CardHeader
                title="Quick links"
                action={
                    <Link
                        href="/resources"
                        className={cx(
                            'inline-flex min-h-11 items-center rounded-control px-2 text-sm font-semibold text-primary hover:bg-surface-2',
                            FOCUS_RING,
                        )}
                    >
                        Manage
                    </Link>
                }
            />
            {main.length ? (
                <>
                    <p className="mb-2 text-sm text-muted">{usingPinned ? 'Your pinned links' : 'Popular for your exam'}</p>
                    <div className={GRID}>
                        {main.map(r => (
                            <ResourceTile key={r.id} resource={r} />
                        ))}
                    </div>
                </>
            ) : null}
            {ai.length ? (
                <>
                    <p className="mb-2 mt-4 text-sm text-muted">Study with AI</p>
                    <div className={GRID}>
                        {ai.map(r => (
                            <ResourceTile key={r.id} resource={r} />
                        ))}
                    </div>
                </>
            ) : null}
        </Card>
    );
}
