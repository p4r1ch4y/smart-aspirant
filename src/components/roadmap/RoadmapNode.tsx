'use client';

import { createContext, useContext } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { STATUS_META } from '@/components/handoff/status';
import { FOCUS_RING, Icon, cx } from '@/design-kit/ui';
import type { TopicStatus } from '@/db/types';
import { rollupText, type Graph, type Rollup } from './buildGraph';

export type RoadmapFlowNode = Node<{ gid: string }, 'roadmap'>;

export interface RoadmapContextValue {
    graph: Graph;
    rollups: ReadonlyMap<string, Rollup>;
    expanded: ReadonlySet<string>;
    selectedId: string | null;
    /** Compact date line per stage id ("23 May 2027, in 174 days"). */
    stageDateLines: ReadonlyMap<string, string>;
    /** `byKeyboard` is true for Enter and Space so focus can move into the status panel. */
    onSelect: (id: string, byKeyboard: boolean) => void;
    onFocusNode: (id: string) => void;
}

export const RoadmapContext = createContext<RoadmapContextValue | null>(null);

function useRoadmap(): RoadmapContextValue {
    const ctx = useContext(RoadmapContext);
    if (!ctx) throw new Error('RoadmapNode must be rendered inside the roadmap canvas.');
    return ctx;
}

const NO_TOPICS_META = { label: 'No topics listed', icon: 'remove_circle_outline', color: 'text-muted' };

const STATUS_BOX: Record<TopicStatus | 'none', string> = {
    'not-started': 'border-muted bg-surface',
    'in-progress': 'border-warning bg-warning/10',
    done: 'border-success bg-success/10',
    none: 'border-dashed border-muted bg-surface',
};

/** One focusable button per box: title, up to two info lines and a status badge (icon plus text). */
export function RoadmapNode({ data }: NodeProps<RoadmapFlowNode>) {
    const ctx = useRoadmap();
    const node = ctx.graph.byId.get(data.gid);
    const roll = ctx.rollups.get(data.gid);
    if (!node || !roll) return null;

    const meta = roll.status ? STATUS_META[roll.status] : NO_TOPICS_META;
    const selected = ctx.selectedId === node.id;
    const collapsed = node.childIds.length > 0 && !ctx.expanded.has(node.id);

    // Topics show their subtopics; every other box shows its date (stages) and how many topics are done.
    const lines: string[] = [];
    const dateLine = node.kind === 'stage' && node.stageId ? ctx.stageDateLines.get(node.stageId) : undefined;
    if (dateLine) lines.push(dateLine);
    if (node.kind === 'topic') {
        if (node.description) lines.push(node.description);
    } else {
        if (node.kind === 'root' && node.description) lines.push(node.description);
        lines.push(rollupText(roll));
    }
    const shown = lines.slice(0, 2);

    return (
        <>
            <Handle type="target" position={Position.Left} isConnectable={false} className="opacity-0" />
            <button
                type="button"
                data-roadmap-node={node.id}
                aria-pressed={selected}
                onClick={e => ctx.onSelect(node.id, e.detail === 0)}
                onFocus={e => {
                    // Keyboard focus only: a tap or click should not move the view.
                    if (e.currentTarget.matches(':focus-visible')) ctx.onFocusNode(node.id);
                }}
                className={cx(
                    'pointer-events-auto flex h-24 w-[232px] cursor-pointer flex-col justify-between rounded-control border-2 px-3 py-2.5 text-left transition-shadow',
                    'hover:shadow-float',
                    FOCUS_RING,
                    STATUS_BOX[roll.status ?? 'none'],
                    selected && 'ring-2 ring-primary',
                )}
            >
                <span className="block min-w-0">
                    <span
                        className={cx(
                            'block text-sm font-semibold leading-5 text-text',
                            shown.length >= 2 ? 'line-clamp-1' : 'line-clamp-2',
                        )}
                    >
                        {node.label}
                    </span>
                    {shown.map(line => (
                        <span key={line} className="block truncate text-xs leading-4 text-muted">
                            {line}
                        </span>
                    ))}
                </span>
                <span className="flex items-center justify-between gap-2">
                    <span className="inline-flex min-w-0 items-center gap-1 text-xs font-semibold leading-5 text-text">
                        <Icon name={meta.icon} className={cx('text-base', meta.color)} />
                        <span className="truncate">{meta.label}</span>
                    </span>
                    {collapsed ? (
                        <span className="shrink-0 text-xs font-semibold leading-5 text-muted">
                            +{node.childIds.length} more
                        </span>
                    ) : null}
                </span>
            </button>
            <Handle type="source" position={Position.Right} isConnectable={false} className="opacity-0" />
        </>
    );
}
