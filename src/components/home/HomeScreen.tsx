'use client';

import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/today/Skeleton';
import { useMounted } from '@/components/today/hooks';

/** The A2UI renderer is loaded only for this screen and only in the browser. */
const HomeSurface = dynamic(() => import('./HomeSurface'), {
    ssr: false,
    loading: () => <HomeSkeleton />,
});

/** Same blocks and heights as the settled Home, so nothing moves when it arrives. */
export function HomeSkeleton({ withGreeting = true }: { withGreeting?: boolean }) {
    return (
        <div className={withGreeting ? 'flex min-h-dvh flex-col gap-4 pb-24 sm:pb-0' : 'flex flex-col gap-4'} aria-busy="true" aria-label="Loading your home">
            {withGreeting ? (
                <div>
                    <Skeleton className="h-8 w-2/3" />
                    <Skeleton className="mt-1 h-5 w-40" />
                </div>
            ) : null}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <div className="flex flex-col gap-6">
                    <Skeleton className="hidden h-52 sm:block" />
                    <div className="flex flex-col gap-2">
                        <Skeleton className="h-11 w-32" />
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}
                        </div>
                    </div>
                </div>
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col gap-2">
                        <Skeleton className="h-11 w-40" />
                        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}
                    </div>
                    <div className="flex flex-col gap-2">
                        <Skeleton className="h-11 w-24" />
                        <div className="grid grid-cols-2 gap-2">
                            <Skeleton className="h-14" />
                            <Skeleton className="h-14" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

/** /dashboard. The A2UI Home; HomeSurface falls back to the previous Today screen if the surface fails. */
export function HomeScreen() {
    const mounted = useMounted();
    if (!mounted) return <HomeSkeleton />;
    return <HomeSurface />;
}
