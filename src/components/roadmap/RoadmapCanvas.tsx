'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Background, MiniMap, ReactFlow, useReactFlow, type Edge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { STATUS_META } from '@/components/handoff/status';
import { errorMessage } from '@/components/exams/helpers';
import { cx, useToast } from '@/design-kit/ui';
import { setTopicStatus } from '@/db';
import type { TopicProgress, TopicStatus } from '@/db/types';
import type { ExamPack } from '@/domain/exam/schema';
import { stageDateLine, type TimelineModel, type TimelineStage } from '@/domain/exam/timeline';
import {
    LARGE_GRAPH,
    NODE_HEIGHT,
    NODE_WIDTH,
    buildGraph,
    computeRollups,
    defaultExpanded,
    layoutGraph,
    toggleExpanded,
} from './buildGraph';
import { KEYBOARD_HELP_ID } from './constants';
import { FullscreenButton, RoadmapControls, motionMs, useViewportActions } from './RoadmapControls';
import { RoadmapContext, RoadmapNode, type RoadmapContextValue, type RoadmapFlowNode } from './RoadmapNode';
import { RoadmapPanel } from './RoadmapPanel';
import { useFullscreen } from './useFullscreen';
import { useFillViewport } from './useFillViewport';
import { boundsOf, centerRect, holdAnchor, initialViewport, isRectInView, type PanDirection } from './viewport';

const nodeTypes = { roadmap: RoadmapNode };

/** Maps the xyflow variables onto design-kit tokens so the canvas follows light, dark and the accent themes. */
const FLOW_VARS = {
    '--xy-background-color': 'var(--color-surface-2)',
    '--xy-background-pattern-color': 'color-mix(in srgb, var(--color-muted) 40%, transparent)',
    '--xy-edge-stroke': 'color-mix(in srgb, var(--color-muted) 75%, transparent)',
    '--xy-edge-stroke-width': '2',
    '--xy-minimap-background-color': 'var(--color-surface)',
    '--xy-minimap-mask-background-color': 'color-mix(in srgb, var(--color-bg) 65%, transparent)',
    '--xy-minimap-mask-stroke-color': 'var(--color-primary)',
    '--xy-minimap-mask-stroke-width': '2',
    '--xy-handle-background-color': 'var(--color-muted)',
    '--xy-handle-border-color': 'var(--color-surface-2)',
} as CSSProperties;

/** Overlay offsets; fullscreen respects the notch and home indicator. */
const INSET = { '--rm-t': '0.75rem', '--rm-r': '0.75rem', '--rm-b': '0.75rem', '--rm-l': '0.75rem' } as CSSProperties;
const INSET_FULLSCREEN = {
    '--rm-t': 'max(0.75rem, env(safe-area-inset-top))',
    '--rm-r': 'max(0.75rem, env(safe-area-inset-right))',
    '--rm-b': 'max(0.75rem, env(safe-area-inset-bottom))',
    '--rm-l': 'max(0.75rem, env(safe-area-inset-left))',
} as CSSProperties;

const ARROW_DIRECTION: Record<string, PanDirection> = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
};
const MINIMAP_COLOR: Record<TopicStatus | 'none', string> = {
    done: 'var(--color-success)',
    'in-progress': 'var(--color-warning)',
    'not-started': 'var(--color-muted)',
    none: 'var(--color-border)',
};

export interface RoadmapCanvasProps {
    pack: ExamPack;
    examId: string;
    progress: ReadonlyMap<string, TopicProgress>;
    timeline: TimelineModel;
}

const MIN_CANVAS_HEIGHT = 448;
// First paint, before the real height is measured: roughly the window minus the bars and padding.
const FALLBACK_SIZE = 'min-h-[28rem] h-[calc(100dvh_-_14rem)] sm:h-[calc(100dvh_-_10rem)]';

/** The map view. Must be rendered inside a ReactFlowProvider. */
export function RoadmapCanvas({ pack, examId, progress, timeline }: RoadmapCanvasProps) {
    const flow = useReactFlow();
    const view = useViewportActions();
    const toast = useToast();

    const graph = useMemo(() => buildGraph(pack), [pack]);
    const [expanded, setExpanded] = useState(() => defaultExpanded(graph));
    const layout = useMemo(() => layoutGraph(graph, expanded), [graph, expanded]);
    const rollups = useMemo(() => computeRollups(graph, progress), [graph, progress]);

    const flowNodes = useMemo<RoadmapFlowNode[]>(
        () =>
            layout.nodes.map(n => ({
                id: n.id,
                type: 'roadmap',
                position: { x: n.x, y: n.y },
                data: { gid: n.id },
                width: NODE_WIDTH,
                height: NODE_HEIGHT,
            })),
        [layout],
    );
    const flowEdges = useMemo<Edge[]>(() => layout.edges.map(e => ({ ...e, type: 'smoothstep' })), [layout]);

    const stages = useMemo(() => new Map<string, TimelineStage>(timeline.stages.map(s => [s.stageId, s])), [timeline]);
    const stageDateLines = useMemo(() => {
        const lines = new Map<string, string>();
        for (const s of timeline.stages) {
            const line = stageDateLine(s);
            if (line) lines.set(s.stageId, line);
        }
        return lines;
    }, [timeline]);

    const wrapRef = useRef<HTMLDivElement>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);
    const fullscreen = useFullscreen(wrapRef, toggleRef);
    const fillHeight = useFillViewport(wrapRef, !fullscreen.active, MIN_CANVAS_HEIGHT);
    const wrapStyle = useMemo<CSSProperties>(
        () => (fullscreen.active ? INSET_FULLSCREEN : { ...INSET, height: fillHeight ?? undefined }),
        [fullscreen.active, fillHeight],
    );
    const firstLayout = useRef(layout);

    // First view: readable zoom, starting at the root. "Fit roadmap to screen" shows everything.
    const onInit = useCallback(() => {
        const el = wrapRef.current;
        const first = firstLayout.current;
        const root = first.positions.get(graph.rootId);
        if (!el || !root) return;
        const boxes = first.nodes.map(n => ({ x: n.x, y: n.y, width: NODE_WIDTH, height: NODE_HEIGHT }));
        const rootBox = { ...root, width: NODE_WIDTH, height: NODE_HEIGHT };
        void flow.setViewport(initialViewport(boundsOf(boxes), rootBox, { width: el.clientWidth, height: el.clientHeight }));
    }, [flow, graph.rootId]);

    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [focusToken, setFocusToken] = useState(0);
    const [announcement, setAnnouncement] = useState('');
    const anchor = useRef<{ id: string; x: number; y: number } | null>(null);

    // Only boxes that are on screen can be selected (a collapsed branch hides its descendants).
    const selected = selectedId && layout.positions.has(selectedId) ? (graph.byId.get(selectedId) ?? null) : null;

    const focusNodeButton = useCallback((id: string) => {
        const buttons = wrapRef.current?.querySelectorAll<HTMLElement>('[data-roadmap-node]') ?? [];
        for (const b of buttons) {
            if (b.dataset.roadmapNode === id) {
                b.focus({ preventScroll: true });
                return;
            }
        }
    }, []);

    const onSelect = useCallback((id: string, byKeyboard: boolean) => {
        setSelectedId(id);
        if (byKeyboard) setFocusToken(t => t + 1);
    }, []);

    const onClose = useCallback(() => {
        if (selectedId) focusNodeButton(selectedId);
        setSelectedId(null);
    }, [focusNodeButton, selectedId]);

    const onFocusNode = useCallback(
        (id: string) => {
            const pos = layout.positions.get(id);
            const el = wrapRef.current;
            if (!pos || !el) return;
            const rect = { x: pos.x, y: pos.y, width: NODE_WIDTH, height: NODE_HEIGHT };
            const size = { width: el.clientWidth, height: el.clientHeight };
            const vp = flow.getViewport();
            if (!isRectInView(rect, vp, size)) void flow.setViewport(centerRect(rect, vp, size), { duration: motionMs() });
        },
        [flow, layout],
    );

    const onToggleExpanded = useCallback(
        (id: string) => {
            const pos = layout.positions.get(id);
            if (pos) anchor.current = { id, ...pos };
            setExpanded(cur => toggleExpanded(cur, id));
        },
        [layout],
    );

    // After a re-layout, keep the box the user just opened where it was on screen.
    useEffect(() => {
        const held = anchor.current;
        if (!held) return;
        anchor.current = null;
        const after = layout.positions.get(held.id);
        if (after) void flow.setViewport(holdAnchor(flow.getViewport(), held, after));
    }, [layout, flow]);

    const onStatus = useCallback(
        (topicId: string, status: TopicStatus) => {
            const title = selected?.title ?? 'Topic';
            setTopicStatus(examId, topicId, status)
                .then(() => setAnnouncement(`${title} marked ${STATUS_META[status].label}`))
                .catch(e => toast.show(errorMessage(e), 'danger'));
        },
        [examId, selected, toast],
    );

    const context = useMemo<RoadmapContextValue>(
        () => ({ graph, rollups, expanded, selectedId: selected?.id ?? null, stageDateLines, onSelect, onFocusNode }),
        [graph, rollups, expanded, selected, stageDateLines, onSelect, onFocusNode],
    );

    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        // Only when the map or a box has focus, so the status panel keeps its own arrow keys.
        const target = e.target as HTMLElement;
        if (target !== e.currentTarget && !target.hasAttribute('data-roadmap-node')) return;
        const dir = ARROW_DIRECTION[e.key];
        if (dir) view.pan(dir);
        else if (e.key === '+' || e.key === '=') view.zoomIn();
        else if (e.key === '-' || e.key === '_') view.zoomOut();
        else if (e.key === '0') view.fit();
        else if (e.key === 'Escape' && selected) onClose();
        else return;
        e.preventDefault();
    };

    const miniMapColor = useCallback(
        (n: RoadmapFlowNode) => MINIMAP_COLOR[rollups.get(n.data.gid)?.status ?? 'none'],
        [rollups],
    );

    return (
        <RoadmapContext.Provider value={context}>
            <div
                ref={wrapRef}
                style={wrapStyle}
                className={cx(
                    'w-full overflow-hidden bg-surface-2 text-text',
                    fullscreen.active ? 'fixed inset-0 z-50' : cx('relative', FALLBACK_SIZE, 'rounded-card border border-border'),
                )}
            >
                <ReactFlow
                    nodes={flowNodes}
                    edges={flowEdges}
                    nodeTypes={nodeTypes}
                    onInit={onInit}
                    minZoom={0.2}
                    maxZoom={1.75}
                    nodesDraggable={false}
                    nodesConnectable={false}
                    nodesFocusable={false}
                    edgesFocusable={false}
                    elementsSelectable={false}
                    disableKeyboardA11y
                    deleteKeyCode={null}
                    selectionKeyCode={null}
                    multiSelectionKeyCode={null}
                    panActivationKeyCode={null}
                    zoomOnDoubleClick={false}
                    onlyRenderVisibleElements={flowNodes.length > LARGE_GRAPH}
                    proOptions={{ hideAttribution: true }}
                    style={FLOW_VARS}
                    className="focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                    tabIndex={0}
                    aria-label="Syllabus roadmap map"
                    aria-describedby={KEYBOARD_HELP_ID}
                    onKeyDown={onKeyDown}
                >
                    <Background gap={20} size={1.5} />
                    <MiniMap<RoadmapFlowNode>
                        position="bottom-left"
                        pannable
                        zoomable
                        ariaLabel="Overview of the roadmap"
                        nodeColor={miniMapColor}
                        nodeStrokeWidth={0}
                        nodeBorderRadius={4}
                        className="hidden rounded-control border border-border sm:block"
                        style={{ width: 176, height: 120, margin: 12 }}
                    />
                </ReactFlow>

                <div className="pointer-events-none absolute inset-0 z-10">
                    <RoadmapPanel
                        node={selected}
                        rollup={selected ? (rollups.get(selected.id) ?? null) : null}
                        stage={selected?.kind === 'stage' && selected.stageId ? (stages.get(selected.stageId) ?? null) : null}
                        expanded={selected ? expanded.has(selected.id) : false}
                        focusToken={focusToken}
                        onStatus={onStatus}
                        onToggleExpanded={onToggleExpanded}
                        onClose={onClose}
                    />
                    <FullscreenButton active={fullscreen.active} onToggle={fullscreen.toggle} buttonRef={toggleRef} />
                    <RoadmapControls />
                </div>
                <p role="status" className="sr-only">
                    {announcement}
                </p>
            </div>
        </RoadmapContext.Provider>
    );
}
