'use client';

import { A2uiSurface } from '@a2ui/react';
import { injectStyles } from '@a2ui/react/styles';
import { Component, useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import type { A2uiSession } from './session';

/** Shows `fallback` when a surface throws while rendering, so a bad payload never blanks the screen. */
class SurfaceBoundary extends Component<
    { fallback: ReactNode; onError?: (message: string) => void; children: ReactNode },
    { failed: boolean }
> {
    state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    componentDidCatch(error: Error) {
        this.props.onError?.(error.message);
    }
    render() {
        return this.state.failed ? this.props.fallback : this.props.children;
    }
}

type RenderableSurface = ComponentProps<typeof A2uiSurface>['surface'];

export interface A2uiSurfaceViewProps {
    session: A2uiSession;
    surfaceId: string;
    /** Rendered when the surface throws while rendering. Required: a surface is never the only way to reach a feature. */
    fallback: ReactNode;
    /** Rendered while the surface does not exist yet (first render). Defaults to `fallback`. Give a placeholder shaped like the result to avoid layout shift. */
    pending?: ReactNode;
    onRenderError?: (message: string) => void;
    className?: string;
}

export function A2uiSurfaceView({ session, surfaceId, fallback, pending, onRenderError, className }: A2uiSurfaceViewProps) {
    const { processor } = session;
    const [surface, setSurface] = useState(() => processor.model.surfacesMap.get(surfaceId));

    useEffect(() => {
        injectStyles();
        const sync = () => setSurface(processor.model.surfacesMap.get(surfaceId));
        sync();
        const created = processor.onSurfaceCreated(sync);
        const deleted = processor.onSurfaceDeleted(sync);
        return () => {
            created.unsubscribe();
            deleted.unsubscribe();
        };
    }, [processor, surfaceId]);

    if (!surface) return <>{pending === undefined ? fallback : pending}</>;
    return (
        <div className={className}>
            <SurfaceBoundary key={surface.id} fallback={fallback} onError={onRenderError}>
                <A2uiSurface surface={surface as unknown as RenderableSurface} />
            </SurfaceBoundary>
        </div>
    );
}
