'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useId, useMemo, useState } from 'react';
import { A2uiSurfaceView } from '@/a2ui';
import { useAppActions } from '@/a2ui/useAppActions';
import { useSurface } from '@/a2ui/useSurface';
import { EXPLORE_SURFACE_ID, exploreComponents, exploreData, filterExplore } from '@/a2ui/surfaces/explore';
import { Icon } from '@/design-kit/ui';
import { ExploreFallback } from './ExploreFallback';
import { IntroTour } from '@/components/intro/IntroTour';
import { useTargets } from '@/db/hooks';

/**
 * Explore drawn by A2UI. The search field is native (type=search, 16 px text so iOS does not zoom)
 * and only changes the data model; the layout never rebuilds while typing.
 */
export default function ExploreSurface() {
    const [query, setQuery] = useState('');
    const inputId = useId();
    const onAction = useAppActions();
    const components = useMemo(() => exploreComponents(), []);
    const groups = useMemo(() => filterExplore(query), [query]);
    const data = useMemo(() => exploreData(groups), [groups]);
    const { session, error } = useSurface({ surfaceId: EXPLORE_SURFACE_ID, components, data, onAction });
    const count = groups.reduce((n, g) => n + g.features.length, 0);
    const params = useSearchParams();
    const router = useRouter();
    const targets = useTargets();
    const tourOpen = params.get('tour') === '1';

    return (
        <div className="flex flex-col gap-4">
            <div role="search" className="relative">
                <label htmlFor={inputId} className="sr-only">Search features</label>
                <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl text-muted" />
                <input
                    id={inputId}
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search, for example videos or timer"
                    autoComplete="off"
                    enterKeyHint="search"
                    className="min-h-12 w-full rounded-control border border-border bg-surface pl-10 pr-3 text-base text-text placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                />
            </div>
            <p className="sr-only" role="status" aria-live="polite">
                {query ? `${count} ${count === 1 ? 'feature' : 'features'} found` : ''}
            </p>
            {count === 0 ? (
                <p className="rounded-card border border-border bg-surface p-4 text-base text-muted">
                    Nothing matches &quot;{query}&quot;. Try a shorter word.
                </p>
            ) : error ? (
                <ExploreFallback groups={groups} />
            ) : (
                <A2uiSurfaceView session={session} surfaceId={EXPLORE_SURFACE_ID} fallback={<ExploreFallback groups={groups} />} />
            )}
            <IntroTour open={tourOpen} onClose={() => router.replace('/explore')} hasTargets={(targets?.length ?? 0) > 0} />
        </div>
    );
}
