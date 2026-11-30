'use client';

import { useEffect, useRef, type KeyboardEvent } from 'react';
import { STATUS_META, STATUS_ORDER } from '@/components/handoff/status';
import { Button, FOCUS_RING, Icon, IconButton, ProgressBar, cx } from '@/design-kit/ui';
import type { TopicStatus } from '@/db/types';
import { DATES_CAVEAT, formatLongDate, stageDateText, type TimelineStage } from '@/domain/exam/timeline';
import { KIND_LABEL, childNoun, rollupText, type GraphNode, type Rollup } from './buildGraph';

const CARD = 'pointer-events-auto rounded-card border border-border bg-surface p-3 text-text shadow-float';

interface PanelProps {
    node: GraphNode | null;
    rollup: Rollup | null;
    /** Date facts when the selected box is a stage. */
    stage: TimelineStage | null;
    expanded: boolean;
    /** Bumps when the panel should take focus (keyboard selection). */
    focusToken: number;
    onStatus: (topicId: string, status: TopicStatus) => void;
    onToggleExpanded: (id: string) => void;
    onClose: () => void;
}

/** Docked card inside the canvas: the legend when nothing is selected, else the selected box's details. */
export function RoadmapPanel({ node, rollup, stage, expanded, focusToken, onStatus, onToggleExpanded, onClose }: PanelProps) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (focusToken > 0) ref.current?.querySelector<HTMLElement>('[data-panel-first]')?.focus();
    }, [focusToken]);

    if (!node || !rollup) {
        return (
            <div
                className={cx(CARD, 'absolute left-[var(--rm-l)] top-[var(--rm-t)] max-w-[calc(100%-6rem)]')}
                role="region"
                aria-label="Status key"
            >
                <p className="text-sm font-bold">Status key</p>
                <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                    {[...STATUS_ORDER].reverse().map(s => (
                        <li key={s} className="inline-flex items-center gap-1.5 text-sm leading-6">
                            <Icon name={STATUS_META[s].icon} className={cx('text-xl', STATUS_META[s].color)} />
                            {STATUS_META[s].label}
                        </li>
                    ))}
                </ul>
                <p className="mt-1 text-sm text-muted">Select a box to see its details.</p>
            </div>
        );
    }

    const noun = childNoun(node);
    const isTopic = node.kind === 'topic' && node.topicId !== null;
    const status: TopicStatus = rollup.status ?? 'not-started';
    const percent = rollup.total === 0 ? 0 : Math.round((rollup.done / rollup.total) * 100);

    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        onClose();
    };

    return (
        <div
            ref={ref}
            role="region"
            aria-labelledby="roadmap-panel-title"
            onKeyDown={onKeyDown}
            className={cx(
                CARD,
                'absolute left-[var(--rm-l)] right-[var(--rm-r)] top-[calc(var(--rm-t)+3.25rem)] max-h-[calc(100%-6rem)] overflow-y-auto',
                'sm:right-auto sm:top-[var(--rm-t)] sm:w-[22rem]',
            )}
        >
            <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1 pt-1">
                    <p className="text-xs leading-4 text-muted">
                        {KIND_LABEL[node.kind]}
                        {node.path ? ` in ${node.path}` : ''}
                    </p>
                    <h2 id="roadmap-panel-title" className="text-base font-bold leading-6">
                        {node.title}
                    </h2>
                </div>
                <IconButton
                    icon="close"
                    aria-label="Close status panel"
                    variant="secondary"
                    onClick={onClose}
                    data-panel-first={isTopic || noun ? undefined : ''}
                />
            </div>

            {isTopic && node.topicId ? (
                <>
                    {node.description ? (
                        <p className="mt-2 line-clamp-3 text-sm text-muted">{node.description}</p>
                    ) : null}
                    <StatusControl
                        label={`Status of ${node.title}`}
                        value={status}
                        onChange={next => onStatus(node.topicId as string, next)}
                    />
                    <p className="mt-2 text-xs text-muted">Saved on this device. The Syllabus screen shows the same status.</p>
                </>
            ) : (
                <div className="mt-2 space-y-2">
                    {stage ? (
                        <div className="text-sm">
                            <p className="font-semibold">{stageDateText(stage)}</p>
                            {stage.officialDate && stage.dateKind === 'own' ? (
                                <p className="text-muted">Official notice date: {formatLongDate(stage.officialDate)}</p>
                            ) : null}
                            {stage.dateKind === 'official' ? (
                                <p className="text-xs text-muted">{DATES_CAVEAT}</p>
                            ) : null}
                        </div>
                    ) : null}
                    <div>
                        <p className="text-sm font-semibold">
                            {rollupText(rollup)}
                            {rollup.inProgress > 0 ? `, ${rollup.inProgress} in progress` : ''}
                        </p>
                        {rollup.total > 0 ? (
                            <ProgressBar className="mt-1" value={percent} label={`${node.title} topics done`} />
                        ) : null}
                    </div>
                    {noun ? (
                        <Button
                            variant="secondary"
                            icon={expanded ? 'unfold_less' : 'unfold_more'}
                            aria-expanded={expanded}
                            data-panel-first=""
                            className="w-full"
                            onClick={() => onToggleExpanded(node.id)}
                        >
                            {expanded ? `Hide ${noun}` : `Show ${node.childIds.length} ${noun}`}
                        </Button>
                    ) : null}
                    <p className="text-xs text-muted">
                        {rollup.total > 0
                            ? 'This is a roll-up. Change the status of a topic to update it.'
                            : 'The official notice lists no topics here, so there is nothing to track.'}
                    </p>
                </div>
            )}
        </div>
    );
}

function StatusControl({ label, value, onChange }: { label: string; value: TopicStatus; onChange: (s: TopicStatus) => void }) {
    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'];
        if (!keys.includes(e.key)) return;
        e.preventDefault();
        e.stopPropagation();
        const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
        const at = STATUS_ORDER.indexOf(value);
        const next = STATUS_ORDER[(at + step + STATUS_ORDER.length) % STATUS_ORDER.length];
        onChange(next);
        e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[STATUS_ORDER.indexOf(next)]?.focus();
    };

    return (
        <div
            role="radiogroup"
            aria-label={label}
            onKeyDown={onKeyDown}
            className="mt-3 grid grid-cols-3 gap-1 rounded-control border border-border bg-surface-2 p-1"
        >
            {STATUS_ORDER.map(s => {
                const checked = s === value;
                return (
                    <button
                        key={s}
                        type="button"
                        role="radio"
                        aria-checked={checked}
                        tabIndex={checked ? 0 : -1}
                        data-panel-first={checked ? '' : undefined}
                        onClick={() => onChange(s)}
                        className={cx(
                            'flex min-h-14 min-w-11 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-center text-sm font-semibold leading-4 transition-colors',
                            FOCUS_RING,
                            checked ? 'bg-surface text-primary shadow-sm' : 'text-muted hover:text-text',
                        )}
                    >
                        <Icon name={STATUS_META[s].icon} className="text-xl" />
                        {STATUS_META[s].label}
                    </button>
                );
            })}
        </div>
    );
}
