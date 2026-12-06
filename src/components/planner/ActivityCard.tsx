'use client';
import { useMemo, useState } from 'react';
import { INPUT_CLASS } from '@/components/exams/ui';
import { dayLabel, formatMinutes } from '@/components/today/helpers';
import { Button, Card, FOCUS_RING, Icon, Segmented, Sheet, cx } from '@/design-kit/ui';
import { usePlannerDaysFrom, useSessions } from '@/db';
import { addDaysToKey } from '@/domain/exam/revision';
import {
    HEATMAP_WEEKS, TREE_PAGE, buildActivity, heatmapRows, subjectsOf, treeDays,
    type ActivityItem, type HeatCell, type HeatLevel, type TopicLookup,
} from '@/domain/planner/activity';
import type { TodayPlan } from './useTodayPlan';
/** How far back sessions and finished cards are read for the tree. */
const HISTORY_DAYS = 120;
const MODES = [
    { value: 'grid', label: 'Heatmap' },
    { value: 'tree', label: 'Days' },
] as const;
type Mode = (typeof MODES)[number]['value'];
const LEVEL_CLASS: Record<HeatLevel, string> = {
    0: 'border-border bg-surface-2 text-muted',
    1: 'border-transparent bg-primary/20 text-text',
    2: 'border-transparent bg-primary/45 text-text',
    3: 'border-transparent bg-primary text-on-primary',
};
const LEVEL_WORDS: Record<HeatLevel, string> = { 0: 'nothing logged', 1: 'light', 2: 'steady', 3: 'long' };
const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const KIND_ICON: Record<ActivityItem['kind'], string> = { focus: 'timer', task: 'task_alt', review: 'event_repeat' };
const KIND_WORD: Record<ActivityItem['kind'], string> = { focus: 'Focus session', task: 'Task', review: 'Topic' };
const minutesText = (m: number) => (m > 0 ? formatMinutes(m) : 'no time logged');
/** Activity from the shared data: focus sessions, finished tasks and finished syllabus cards. */
export function ActivityCard({ plan }: { plan: TodayPlan }) {
    const { todayKey } = plan;
    const from = addDaysToKey(todayKey, -HISTORY_DAYS);
    const sessions = useSessions(from, todayKey);
    const days = usePlannerDaysFrom(from);
    const [mode, setMode] = useState<Mode>('grid');
    const [subject, setSubject] = useState('');
    const [open, setOpen] = useState<string | null>(null);
    const [shown, setShown] = useState(TREE_PAGE);
    const items = useMemo(() => {
        if (!sessions || !days) return null;
        const lookup: TopicLookup = (examId, topicId) => {
            if (examId !== plan.pack?.id) return null;
            const hit = plan.flat.find(f => f.topic.id === topicId);
            return hit ? { name: hit.topic.name, subject: hit.subjectName } : null;
        };
        return buildActivity({ tasks: plan.tasks, sessions, days, lookup });
    }, [sessions, days, plan.tasks, plan.pack, plan.flat]);
    if (!items) return null;
    const subjects = subjectsOf(items);
    const filter = subject && subjects.includes(subject) ? subject : null;
    return (
        <Card className="flex flex-col gap-4">
            <div className="flex min-h-11 items-center justify-between gap-3">
                <h2 className="text-xl font-bold leading-7 text-text">Activity</h2>
            </div>
            <Segmented aria-label="Activity view" options={MODES} value={mode} onChange={setMode} className="w-full" />
            {subjects.length > 1 ? (
                <div className="space-y-1.5">
                    <label htmlFor="pl-act-subject" className="block text-sm font-semibold text-text">Subject</label>
                    <select id="pl-act-subject" className={INPUT_CLASS} value={filter ?? ''} onChange={e => { setSubject(e.target.value); setShown(TREE_PAGE); }}>
                        <option value="">All subjects</option>
                        {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
            ) : null}
            {items.length === 0 ? (
                <p className="text-base text-muted">Nothing studied yet. Finish a task or a focus session and it shows up here.</p>
            ) : mode === 'grid' ? (
                <Heatmap items={items} todayKey={todayKey} subject={filter} onOpen={setOpen} />
            ) : (
                <Tree items={items} todayKey={todayKey} subject={filter} shown={shown} onMore={() => setShown(n => n + TREE_PAGE)} />
            )}
            <DaySheet dateKey={open} items={items} subject={filter} onClose={() => setOpen(null)} />
        </Card>
    );
}
function Heatmap({ items, todayKey, subject, onOpen }: { items: ActivityItem[]; todayKey: string; subject: string | null; onOpen: (key: string) => void }) {
    const rows = useMemo(() => heatmapRows(items, todayKey, subject, HEATMAP_WEEKS), [items, todayKey, subject]);
    const total = rows.flat().reduce((n, c) => n + c.minutes, 0);
    return (
        <div className="flex flex-col gap-2">
            <p className="text-sm text-muted">
                {formatMinutes(total)} over the last {HEATMAP_WEEKS} weeks{subject ? ` in ${subject}` : ''}. Darker means more time.
            </p>
            <div className="mx-auto flex w-full max-w-[22rem] flex-col gap-0.5" role="group" aria-label="Study days, newest week last">
                <div className="grid grid-cols-7 gap-0.5" aria-hidden="true">
                    {WEEKDAY_LETTERS.map((l, i) => <span key={i} className="text-center text-xs font-semibold text-muted">{l}</span>)}
                </div>
                {rows.map(row => (
                    <div key={row[0].dateKey} className="grid grid-cols-7 gap-0.5">
                        {row.map(cell => <HeatButton key={cell.dateKey} cell={cell} isToday={cell.dateKey === todayKey} onOpen={onOpen} />)}
                    </div>
                ))}
            </div>
            <div className="flex items-center justify-center gap-2 text-xs text-muted" aria-hidden="true">
                <span>Less</span>
                {([0, 1, 2, 3] as const).map(l => <span key={l} className={cx('size-4 rounded border', LEVEL_CLASS[l])} />)}
                <span>More</span>
            </div>
        </div>
    );
}
function HeatButton({ cell, isToday, onOpen }: { cell: HeatCell; isToday: boolean; onOpen: (key: string) => void }) {
    const day = Number(cell.dateKey.slice(8));
    if (cell.future) return <span aria-hidden="true" className="min-h-11 rounded-control border border-dashed border-border" />;
    return (
        <button
            type="button"
            onClick={() => onOpen(cell.dateKey)}
            aria-label={`${dayLabel(cell.dateKey)}${isToday ? ' (today)' : ''}, ${cell.count ? `${LEVEL_WORDS[cell.level]}, ${minutesText(cell.minutes)}, ${cell.count} ${cell.count === 1 ? 'item' : 'items'}` : LEVEL_WORDS[0]}`}
            className={cx(
                'flex min-h-11 items-center justify-center rounded-control border text-sm font-semibold',
                LEVEL_CLASS[cell.level],
                isToday && 'outline outline-2 -outline-offset-2 outline-primary',
                FOCUS_RING,
            )}
        >
            {day}
        </button>
    );
}
function Tree({ items, todayKey, subject, shown, onMore }: { items: ActivityItem[]; todayKey: string; subject: string | null; shown: number; onMore: () => void }) {
    const { days, total } = useMemo(() => treeDays(items, todayKey, subject, shown), [items, todayKey, subject, shown]);
    if (days.length === 0) return <p className="text-base text-muted">No activity{subject ? ` for ${subject}` : ''} yet.</p>;
    return (
        <div className="flex flex-col gap-2">
            <ul className="flex flex-col divide-y divide-border">
                {days.map((d, i) => (
                    <li key={d.dateKey}>
                        <details open={i === 0}>
                            <summary className={cx('flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-control py-2', FOCUS_RING)}>
                                <span className="text-base font-medium text-text">{d.dateKey === todayKey ? 'Today' : dayLabel(d.dateKey)}</span>
                                <span className="text-sm text-muted">{minutesText(d.minutes)}, {d.count} {d.count === 1 ? 'item' : 'items'}</span>
                            </summary>
                            <div className="flex flex-col gap-3 pb-3 pl-3">
                                {d.groups.map(g => (
                                    <div key={g.subject} className="flex flex-col gap-1">
                                        <p className="text-sm font-semibold text-text">{g.subject} <span className="font-normal text-muted">{g.minutes ? formatMinutes(g.minutes) : ''}</span></p>
                                        <ItemList items={g.items} />
                                    </div>
                                ))}
                            </div>
                        </details>
                    </li>
                ))}
            </ul>
            {total > days.length ? <Button variant="secondary" onClick={onMore}>Show {Math.min(TREE_PAGE, total - days.length)} more days</Button> : null}
        </div>
    );
}
function ItemList({ items }: { items: ActivityItem[] }) {
    return (
        <ul className="flex flex-col gap-1">
            {items.map(i => (
                <li key={i.id} className="flex min-h-8 items-center gap-2 text-base text-text">
                    <Icon name={KIND_ICON[i.kind]} className="text-lg text-muted" />
                    <span className="min-w-0 flex-1 truncate"><span className="sr-only">{KIND_WORD[i.kind]}: </span>{i.title}</span>
                    {i.minutes ? <span className="shrink-0 text-sm text-muted">{formatMinutes(i.minutes)}</span> : null}
                </li>
            ))}
        </ul>
    );
}
function DaySheet({ dateKey, items, subject, onClose }: { dateKey: string | null; items: ActivityItem[]; subject: string | null; onClose: () => void }) {
    const list = dateKey ? items.filter(i => i.dateKey === dateKey && (subject === null || i.subject === subject)) : [];
    const minutes = list.reduce((n, i) => n + i.minutes, 0);
    return (
        <Sheet open={dateKey !== null} onClose={onClose} title={dateKey ? dayLabel(dateKey) : 'Day'}>
            {list.length ? (
                <div className="flex flex-col gap-3">
                    <p className="text-base text-muted">{minutesText(minutes)}, {list.length} {list.length === 1 ? 'item' : 'items'}{subject ? ` in ${subject}` : ''}.</p>
                    <ItemList items={list} />
                </div>
            ) : (
                <p className="text-base text-muted">Nothing logged this day. Rest days count too.</p>
            )}
        </Sheet>
    );
}
