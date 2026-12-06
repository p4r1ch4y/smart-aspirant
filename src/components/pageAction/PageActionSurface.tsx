'use client';

import { useCallback, useMemo } from 'react';
import { A2uiSurfaceView, type A2uiAction } from '@/a2ui';
import { useAppActions } from '@/a2ui/useAppActions';
import { useSurface } from '@/a2ui/useSurface';
import { pageActionComponents, pageActionData, pageActionKey, type PageAction } from '@/a2ui/surfaces/pageAction';
import { PageActionFallback } from './PageActionFallback';

export interface PageActionSurfaceProps {
    surfaceId: string;
    action: PageAction;
    /** Handles page-only actions (for example "addLink"). Return true when handled. */
    onPageAction?: (a: A2uiAction) => boolean;
}

export default function PageActionSurface({ surfaceId, action, onPageAction }: PageActionSurfaceProps) {
    const appActions = useAppActions();
    const onAction = useCallback(
        (a: A2uiAction) => {
            if (onPageAction?.(a)) return;
            appActions(a);
        },
        [onPageAction, appActions],
    );
    const key = pageActionKey(action);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- rebuilt only when icon or action change (see pageActionKey)
    const components = useMemo(() => pageActionComponents(action), [key]);
    const data = useMemo(() => pageActionData(action), [action]);
    const { session, error } = useSurface({ surfaceId, components, data, onAction });
    const fallback = <PageActionFallback action={action} onAction={onAction} />;
    if (error) return fallback;
    return <A2uiSurfaceView session={session} surfaceId={surfaceId} fallback={fallback} />;
}
