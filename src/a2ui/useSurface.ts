'use client';

/**
 * Owns one A2UI session for one surface on a page.
 *
 * - `components` is the static layout (from a surface builder). When its identity changes the
 *   surface is rebuilt; callers memoise it on the few inputs that change the layout.
 * - `data` is the data model. Each change is sent as one `updateDataModel` at "/", so
 *   components update in place without a rebuild.
 * - Taps go to the dispatcher from `useAppActions`.
 */
import { useEffect, useState } from 'react';
import { APP_CATALOG_ID, appCatalog } from './catalogs';
import { createA2uiSession, type A2uiAction, type A2uiSession } from './session';

export interface UseSurfaceOptions {
    surfaceId: string;
    components: ReadonlyArray<Record<string, unknown>>;
    data: Record<string, unknown>;
    onAction: (action: A2uiAction) => void;
    /** False while the page's data is still loading: nothing is built until it turns true. Default true. */
    enabled?: boolean;
}

export interface SurfaceState {
    session: A2uiSession;
    /** Last rejection or render failure, if any. The page shows its native fallback then. */
    error: string | null;
}

export function useSurface({ surfaceId, components, data, onAction, enabled = true }: UseSurfaceOptions): SurfaceState {
    const [error, setError] = useState<string | null>(null);
    const [session] = useState(() => createA2uiSession({ catalogs: [appCatalog] }));

    useEffect(() => {
        session.setHandlers({
            onAction,
            onError: (m) => {
                setError(m);
                if (process.env.NODE_ENV !== 'production') console.warn(`[a2ui:${surfaceId}]`, m);
            },
        });
    }, [session, surfaceId, onAction]);

    useEffect(() => () => session.dispose(), [session]);

    // Layout: rebuild the surface when the component list changes.
    useEffect(() => {
        if (!enabled) return;
        const exists = session.processor.model.surfacesMap.has(surfaceId);
        session.process([
            ...(exists ? [{ version: '1.0', deleteSurface: { surfaceId } }] : []),
            { version: '1.0', createSurface: { surfaceId, catalogId: APP_CATALOG_ID } },
            { version: '1.0', updateComponents: { surfaceId, components: [...components] } },
        ]);
    }, [session, surfaceId, components, enabled]);

    // Data: push the whole model; cheap at this size and keeps bindings simple.
    useEffect(() => {
        if (!enabled || !session.processor.model.surfacesMap.has(surfaceId)) return;
        session.process([{ version: '1.0', updateDataModel: { surfaceId, path: '/', value: data } }]);
    }, [session, surfaceId, components, data, enabled]);

    return { session, error };
}
