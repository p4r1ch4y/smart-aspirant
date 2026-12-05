'use client';

import dynamic from 'next/dynamic';
import { EXPLORE_GROUPS } from '@/a2ui/surfaces/explore';
import { useMounted } from '@/components/today/hooks';
import { ExploreFallback } from './ExploreFallback';

/** Before the renderer loads, the plain list is already usable (and is what the server prerenders). */
const ExploreSurface = dynamic(() => import('./ExploreSurface'), {
    ssr: false,
    loading: () => <ExploreFallback groups={EXPLORE_GROUPS} />,
});

export function ExploreScreen() {
    const mounted = useMounted();
    return (
        <div className="flex flex-col gap-4">
            {/* The top bar already shows "Explore"; the heading stays for screen readers. */}
            <header>
                <h1 className="sr-only">Explore</h1>
                <p className="text-base text-muted">Everything this companion offers, one tap each.</p>
            </header>
            {mounted ? <ExploreSurface /> : <ExploreFallback groups={EXPLORE_GROUPS} />}
        </div>
    );
}
