'use client';
import { useState } from 'react';
import { Button, Card, EmptyState, IconButton } from '@/design-kit/ui';
import { deletePlannerTask, moveTask, restorePlannerTask } from '@/db';
import type { PlannerTask } from '@/db/types';
import type { PlannerApi } from './usePlanner';

/** Tasks with no day yet. Each row can go to today, be edited or deleted (with undo). */
export function BacklogView({ tasks, todayKey, run, onAdd, onEdit }: {
    tasks: PlannerTask[];
    todayKey: string;
    run: PlannerApi['run'];
    onAdd: () => void;
    onEdit: (taskId: string) => void;
}) {
    const [removed, setRemoved] = useState<{ id: string; title: string } | null>(null);
    const items = tasks.filter(t => t.list === 'backlog' && t.status === 'pending');
    return (
        <div className="flex flex-col gap-4">
            <Card>
                <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
                    <h2 className="text-xl font-bold leading-7 text-text">Backlog</h2>
                    <Button icon="add" variant="secondary" onClick={onAdd}>Add task</Button>
                </div>
                {items.length === 0 ? (
                    <EmptyState icon="inbox" message="Nothing waiting. Park tasks here when you do not want them on today's list." />
                ) : (
                    <ul className="flex flex-col divide-y divide-border">
                        {items.map(t => (
                            <li key={t.id} className="flex min-h-14 items-center gap-1 py-1">
                                <div className="min-w-0 flex-1 px-1">
                                    <p className="truncate text-base font-medium text-text">{t.title}</p>
                                    <p className="truncate text-sm text-muted">{[t.subject, `${t.minutes} min`].filter(Boolean).join(' - ')}</p>
                                </div>
                                <IconButton icon="today" aria-label={`Add ${t.title} to today`} onClick={() => void run(() => moveTask(t.id, 'today', todayKey), 'Added to today')} />
                                <IconButton icon="edit" aria-label={`Edit ${t.title}`} onClick={() => onEdit(t.id)} />
                                <IconButton
                                    icon="delete"
                                    aria-label={`Delete ${t.title}`}
                                    onClick={() => void run(() => deletePlannerTask(t.id)).then(ok => ok && setRemoved({ id: t.id, title: t.title }))}
                                />
                            </li>
                        ))}
                    </ul>
                )}
            </Card>
            {removed ? (
                <div role="status" className="flex min-h-11 items-center justify-between gap-3 rounded-control border border-border bg-surface px-3">
                    <span className="min-w-0 truncate text-base text-text">Deleted {removed.title}</span>
                    <Button variant="ghost" onClick={() => { void run(() => restorePlannerTask(removed.id)); setRemoved(null); }}>Undo</Button>
                </div>
            ) : null}
        </div>
    );
}
