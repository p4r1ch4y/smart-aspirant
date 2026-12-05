'use client';

import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { useToast } from '@/design-kit/ui';
import { useTracker } from '@/context/TrackerContext';
import { createActionDispatcher } from './actions';
import { isKnownUrl, openExternal, resourceUrl, togglePinSetting } from './links';
import type { A2uiAction } from './session';

/**
 * Dispatcher wired to the router, Dexie pins, the planner and an optional page panel handler.
 * Pass a stable `openPanel` (useCallback) so the dispatcher is not rebuilt every render.
 */
export function useAppActions(openPanel?: (panel: string) => void): (action: A2uiAction) => void {
    const router = useRouter();
    const toast = useToast();
    const { startTask } = useTracker();

    return useMemo(() => {
        const dispatch = createActionDispatcher({
            navigate: (href) => router.push(href),
            openExternal,
            togglePin: (id) => {
                void togglePinSetting(id).then((ok) => {
                    if (!ok) toast.show('You can pin up to 12 links. Unpin one first.');
                });
            },
            startTask,
            openPanel,
            resourceUrl,
            isKnownUrl,
            onRejected: (reason) => {
                if (process.env.NODE_ENV !== 'production') console.warn('[a2ui] action ignored:', reason);
            },
        });
        return (a: A2uiAction) => {
            dispatch(a);
        };
    }, [router, toast, startTask, openPanel]);
}
