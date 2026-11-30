'use client';

import { useMemo, type Ref } from 'react';
import { useReactFlow } from '@xyflow/react';
import { FOCUS_RING, Icon, cx } from '@/design-kit/ui';
import { panViewport, type PanDirection } from './viewport';

/** Animation length for view moves; 0 when the user prefers reduced motion. */
export function motionMs(ms = 200): number {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 0;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms;
}

/** Pan, zoom and fit, shared by the on-screen buttons and the keyboard shortcuts. Needs a ReactFlowProvider. */
export function useViewportActions() {
    const flow = useReactFlow();
    return useMemo(
        () => ({
            pan: (dir: PanDirection) => {
                void flow.setViewport(panViewport(flow.getViewport(), dir), { duration: motionMs() });
            },
            zoomIn: () => void flow.zoomIn({ duration: motionMs() }),
            zoomOut: () => void flow.zoomOut({ duration: motionMs() }),
            fit: () => void flow.fitView({ padding: 0.12, maxZoom: 1.25, duration: motionMs(300) }),
        }),
        [flow],
    );
}

const BUTTON =
    'pointer-events-auto inline-flex size-11 items-center justify-center rounded-control border border-border bg-surface text-text transition-colors hover:bg-surface-2 active:bg-surface-2';

function ControlButton({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
    return (
        <button type="button" aria-label={label} onClick={onClick} className={cx(BUTTON, FOCUS_RING)}>
            <Icon name={icon} className="text-2xl" />
        </button>
    );
}

/** Bottom-right cluster: a D-pad (pan and fit) with the zoom buttons in a column beside it. */
export function RoadmapControls() {
    const view = useViewportActions();
    const gap = <span aria-hidden="true" />;
    return (
        <div
            role="group"
            aria-label="Map controls"
            className="absolute bottom-[var(--rm-b)] right-[var(--rm-r)] flex items-center gap-2"
        >
            <div className="grid grid-cols-3 gap-2">
                {gap}
                <ControlButton icon="arrow_upward" label="Pan up" onClick={() => view.pan('up')} />
                {gap}
                <ControlButton icon="arrow_back" label="Pan left" onClick={() => view.pan('left')} />
                <ControlButton icon="center_focus_strong" label="Fit roadmap to screen" onClick={view.fit} />
                <ControlButton icon="arrow_forward" label="Pan right" onClick={() => view.pan('right')} />
                {gap}
                <ControlButton icon="arrow_downward" label="Pan down" onClick={() => view.pan('down')} />
                {gap}
            </div>
            <div className="flex flex-col gap-2">
                <ControlButton icon="add" label="Zoom in" onClick={view.zoomIn} />
                <ControlButton icon="remove" label="Zoom out" onClick={view.zoomOut} />
            </div>
        </div>
    );
}

/** Top-right toggle. `buttonRef` lets the canvas return focus here when fullscreen ends. */
export function FullscreenButton({
    active,
    onToggle,
    buttonRef,
}: {
    active: boolean;
    onToggle: () => void;
    buttonRef: Ref<HTMLButtonElement>;
}) {
    return (
        <button
            ref={buttonRef}
            type="button"
            aria-label={active ? 'Exit fullscreen' : 'Enter fullscreen'}
            aria-pressed={active}
            onClick={onToggle}
            className={cx(BUTTON, FOCUS_RING, 'absolute right-[var(--rm-r)] top-[var(--rm-t)]')}
        >
            <Icon name={active ? 'fullscreen_exit' : 'fullscreen'} className="text-2xl" />
        </button>
    );
}
