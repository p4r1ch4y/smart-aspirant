'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { focusRoute } from '@/a2ui/actions';
import type { PageAction as PageActionData } from '@/a2ui/surfaces/pageAction';
import { PageAction } from '@/components/pageAction/PageAction';
import { Button, Card, Chip, EmptyState, Sheet } from '@/design-kit/ui';
import { Field, INPUT_CLASS } from '@/components/exams/ui';
import {
    addPlannerTask, completeDerived, completePlannerTask, deletePlannerTask, dismissDerived, endDay,
    moveTask, restorePlannerTask, setDayEnergy, setSetting, updatePlannerTask,
} from '@/db';
import { daysBetweenKeys } from '@/utils/date';
import { addDaysToKey } from '@/domain/exam/revision';
import { waitingFor } from '@/domain/planner/tasks';
import { capFor, type TodayCard } from '@/domain/planner/today';
import { WhySheet } from './WhySheet';
import { ActionsSheet, BehindSheet, ConfidenceSheet, DailyTimeSheet } from './Sheets';
import { TaskRow } from './TaskRow';
import { DAILY_MINUTES_SETTING, type TodayPlan } from './useTodayPlan';
import type { PlannerApi } from './usePlanner';

const startContext = (card: TodayCard): Record<string, unknown> =>
    card.examId && card.topicId
        ? { examId: card.examId, topicId: card.topicId, ...(card.kind === 'review' ? { preset: '25' } : {}) }
        : { preset: '25' };

/** The docked "Next task" card: the first card that can be started now. */
export function nextAction(card: TodayCard | null): PageActionData | null {
    if (!card) return null;
    return {
        eyebrow: card.kind === 'review' ? 'Next up: review due' : 'Next up',
        title: card.title,
        subtitle: [card.subject, `${card.minutes} min`].filter(Boolean).join(' - '),
        icon: card.kind === 'review' ? 'event_repeat' : 'play_circle',
        button: 'Start',
        placement: 'dock',
        action: { name: 'startFocus', context: startContext(card) },
    };
}

export function TodayView({ plan, run, onAdd, onEdit }: {
    plan: TodayPlan;
    run: PlannerApi['run'];
    onAdd: () => void;
    onEdit: (taskId: string) => void;
}) {
    const router = useRouter();
    const { todayKey } = plan;
    const [menu, setMenu] = useState<TodayCard | null>(null);
    const [rate, setRate] = useState<TodayCard | null>(null);
    const [behind, setBehind] = useState(false);
    const [daily, setDaily] = useState(false);
    const [why, setWhy] = useState(false);
    const [ending, setEnding] = useState(false);
    const [reflection, setReflection] = useState('');
    const [removed, setRemoved] = useState<{ id: string; title: string } | null>(null);
    const used = plan.cards.reduce((n, c) => n + c.minutes, 0);
    const cap = capFor(plan.dailyMinutes, plan.energy, plan.welcomeBack);
    const action = useMemo(() => nextAction(plan.nextCard), [plan.nextCard]);
    const waits = (c: TodayCard) => {
        const t = c.taskId ? plan.tasks.find(x => x.id === c.taskId) : null;
        return t ? waitingFor(t, plan.tasks).map(x => x.title) : [];
    };
    const finish = (card: TodayCard, confidence: 1 | 2 | 3 | 4 | 5 | null) =>
        run(() => (card.taskId ? completePlannerTask(card.taskId, confidence, todayKey) : completeDerived(card.key, confidence, todayKey)), 'Done. Nice work.');
    const onDone = (card: TodayCard) => {
        if (card.locked) return;
        if (card.examId && card.topicId) setRate(card);
        else void finish(card, null);
    };
    const handlers = {
        done: onDone,
        start: (c: TodayCard) => router.push(focusRoute(startContext(c))),
        notToday: (c: TodayCard) => void run(() => dismissDerived(c.key, todayKey), 'Skipped for today'),
        tomorrow: (c: TodayCard) => void run(() => updatePlannerTask(c.taskId!, { dateKey: addDaysToKey(todayKey, 1) }), 'Moved to tomorrow'),
        backlog: (c: TodayCard) => void run(() => moveTask(c.taskId!, 'backlog'), 'Moved to backlog'),
        edit: (c: TodayCard) => onEdit(c.taskId!),
        remove: (c: TodayCard) => {
            const id = c.taskId!;
            void run(() => deletePlannerTask(id)).then(ok => ok && setRemoved({ id, title: c.title }));
        },
    };
    const addSuggested = (items: { topicId: string; minutes: number }[]) =>
        run(async () => {
            for (const it of items) {
                const hit = plan.flat.find(f => f.topic.id === it.topicId);
                if (!hit || !plan.pack) continue;
                await addPlannerTask({
                    title: hit.topic.name, minutes: it.minutes, kind: 'topic', list: 'today', dateKey: todayKey,
                    examId: plan.pack.id, topicId: it.topicId, subject: hit.subjectName, source: 'ai',
                });
            }
        }, 'Added to today');
    const daysToExam = plan.examDateKey ? daysBetweenKeys(todayKey, plan.examDateKey) : null;
    const empty = plan.cards.length === 0;
    return (
        <div className="flex flex-col gap-4 pb-24 sm:pb-0">
            {!plan.pack && empty ? (
                <Card>
                    <EmptyState
                        icon="flag"
                        message="Pick your exam to get reviews and the next topic each day. You can still add your own tasks."
                        action={{ label: 'Choose my exams', href: '/welcome' }}
                    />
                </Card>
            ) : null}
            <Card>
                <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
                    <h2 className="text-xl font-bold leading-7 text-text">Today</h2>
                    <Button icon="add" onClick={onAdd}>Add task</Button>
                </div>
                {plan.welcomeBack ? (
                    <p className="mb-3 rounded-control bg-surface-2 p-3 text-base text-text">Welcome back. Here is a lighter list to ease in.</p>
                ) : null}
                {plan.energy === 'low' && !plan.welcomeBack ? (
                    <p className="mb-3 rounded-control bg-surface-2 p-3 text-base text-text">Lighter day on. Fewer items, less time.</p>
                ) : null}
                {plan.day?.closedAt ? <p className="mb-3 text-sm text-muted">You ended today. Open tasks moved to tomorrow.</p> : null}
                {empty ? (
                    <p className="py-4 text-base text-muted">
                        {plan.doneToday > 0 ? 'Everything planned for today is done.' : 'Nothing planned yet. Add a task to start your day.'}
                    </p>
                ) : (
                    <>
                        <p className="mb-1 text-sm text-muted">{used} of {cap} min planned. {plan.doneToday} done today.</p>
                        <ul className="flex flex-col divide-y divide-border">
                            {plan.cards.map(c => (
                                <TaskRow key={c.key} card={c} waitingFor={waits(c)} onDone={onDone} onMenu={setMenu} />
                            ))}
                        </ul>
                    </>
                )}
                {plan.overflow.length ? (
                    <details className="mt-3 border-t border-border pt-3">
                        <summary className="flex min-h-11 cursor-pointer items-center text-base font-medium text-text">
                            Later ({plan.overflow.length})
                        </summary>
                        <ul className="flex flex-col divide-y divide-border">
                            {plan.overflow.map(c => (
                                <TaskRow key={c.key} card={c} waitingFor={waits(c)} onDone={onDone} onMenu={setMenu} />
                            ))}
                        </ul>
                    </details>
                ) : null}
            </Card>
            {removed ? (
                <div role="status" className="flex min-h-11 items-center justify-between gap-3 rounded-control border border-border bg-surface px-3">
                    <span className="min-w-0 truncate text-base text-text">Deleted {removed.title}</span>
                    <Button variant="ghost" onClick={() => { void run(() => restorePlannerTask(removed.id)); setRemoved(null); }}>Undo</Button>
                </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
                <Chip icon="support" onClick={() => setBehind(true)}>Behind today?</Chip>
                <Chip icon="timer" onClick={() => setDaily(true)}>Daily time: {Math.round(plan.dailyMinutes / 6) / 10} h</Chip>
                <Chip icon="help" onClick={() => setWhy(true)}>Why this list?</Chip>
                <Chip icon="bedtime" onClick={() => setEnding(true)}>End day</Chip>
            </div>
            {action ? <PageAction surfaceId="planner-action" action={action} /> : null}
            <ActionsSheet card={menu} onClose={() => setMenu(null)} handlers={handlers} />
            <ConfidenceSheet card={rate} onClose={() => setRate(null)} onPick={(c, conf) => { setRate(null); void finish(c, conf); }} />
            <BehindSheet
                open={behind}
                onClose={() => setBehind(false)}
                cards={[...plan.cards, ...plan.overflow]}
                energy={plan.energy}
                topicsForAi={plan.flat.slice(0, 60).map(f => ({ id: f.topic.id, name: f.topic.name, subject: f.subjectName }))}
                dailyMinutes={plan.dailyMinutes}
                daysToExam={daysToExam}
                onSetEnergy={e => void run(() => setDayEnergy(todayKey, e), e === 'low' ? 'Lighter day on' : 'Back to a normal day')}
                onAddSuggestion={items => void addSuggested(items)}
            />
            <WhySheet open={why} onClose={() => setWhy(false)} cards={plan.cards} cap={cap} energy={plan.energy} welcomeBack={plan.welcomeBack} />
            <DailyTimeSheet
                open={daily}
                onClose={() => setDaily(false)}
                minutes={plan.dailyMinutes}
                onSave={m => void run(() => setSetting(DAILY_MINUTES_SETTING, m), 'Daily time saved')}
            />
            <Sheet open={ending} onClose={() => setEnding(false)} title="End your day">
                <div className="flex flex-col gap-4">
                    <p className="text-base text-muted">Unfinished tasks move to tomorrow quietly. Tomorrow builds a fresh list.</p>
                    <Field label="One line on today (optional)" htmlFor="pl-reflect">
                        <input id="pl-reflect" className={INPUT_CLASS} value={reflection} maxLength={300} onChange={e => setReflection(e.target.value)} />
                    </Field>
                    <Button
                        size="lg"
                        onClick={() => {
                            setEnding(false);
                            void run(() => endDay(todayKey, reflection), 'Day ended. Rest well.').then(() => setReflection(''));
                        }}
                    >
                        End day
                    </Button>
                </div>
            </Sheet>
        </div>
    );
}
