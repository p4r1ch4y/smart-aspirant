'use client';
import { useState } from 'react';
import { Field, INPUT_CLASS } from '@/components/exams/ui';
import { Button, Segmented, Sheet } from '@/design-kit/ui';
import type { FlatTopic } from '@/domain/exam/selectors';
import type { PlannerTask } from '@/db/types';
import { parseTaskLocal } from '@/domain/planner/parseTask';
import { simplify } from '@/domain/planner/tasks';
import type { TodayCard } from '@/domain/planner/today';
import { aiErrorMessage } from '@/services/geminiService';
import { aiParseTask, aiSuggestPlan } from '@/services/plannerAi';
import { AiGate } from './AiGate';

const CONFIDENCE = [
    { value: 1, label: 'Shaky', hint: 'Review soon' },
    { value: 2, label: 'Unsure', hint: '' },
    { value: 3, label: 'Okay', hint: '' },
    { value: 4, label: 'Good', hint: '' },
    { value: 5, label: 'Solid', hint: 'Review later' },
] as const;

/** How well did it go? Sets the next review date for syllabus topics. */
export function ConfidenceSheet({ card, onPick, onClose }: {
    card: TodayCard | null;
    onPick: (card: TodayCard, confidence: 1 | 2 | 3 | 4 | 5 | null) => void;
    onClose: () => void;
}) {
    return (
        <Sheet open={!!card} onClose={onClose} title="How did it go?">
            {card ? (
                <div className="flex flex-col gap-3">
                    <p className="text-base text-muted">{card.title}. Your answer sets when this comes back for review.</p>
                    <div className="grid grid-cols-5 gap-2">
                        {CONFIDENCE.map(c => (
                            <Button key={c.value} variant="secondary" className="px-0" onClick={() => onPick(card, c.value)}>
                                {c.value}
                            </Button>
                        ))}
                    </div>
                    <div className="flex justify-between text-sm text-muted" aria-hidden="true">
                        <span>1 Shaky</span>
                        <span>5 Solid</span>
                    </div>
                    <Button variant="ghost" onClick={() => onPick(card, null)}>Skip rating</Button>
                </div>
            ) : null}
        </Sheet>
    );
}

/** Row menu for one card. Stored tasks can be edited, moved and deleted; derived cards can only be skipped for today. */
export function ActionsSheet({ card, onClose, handlers }: {
    card: TodayCard | null;
    onClose: () => void;
    handlers: {
        done: (c: TodayCard) => void;
        start: (c: TodayCard) => void;
        notToday: (c: TodayCard) => void;
        tomorrow: (c: TodayCard) => void;
        backlog: (c: TodayCard) => void;
        edit: (c: TodayCard) => void;
        remove: (c: TodayCard) => void;
    };
}) {
    const stored = !!card?.taskId;
    const act = (fn: (c: TodayCard) => void) => () => {
        if (!card) return;
        onClose();
        fn(card);
    };
    return (
        <Sheet open={!!card} onClose={onClose} title={card?.title ?? 'Task'}>
            <div className="flex flex-col gap-2">
                <Button icon="check_circle" disabled={card?.locked} onClick={act(handlers.done)}>Done</Button>
                <Button icon="play_arrow" variant="secondary" onClick={act(handlers.start)}>Start focus</Button>
                {stored ? (
                    <>
                        <Button icon="event" variant="secondary" onClick={act(handlers.tomorrow)}>Do tomorrow</Button>
                        <Button icon="inbox" variant="secondary" onClick={act(handlers.backlog)}>Move to backlog</Button>
                        <Button icon="edit" variant="secondary" onClick={act(handlers.edit)}>Edit</Button>
                        <Button icon="delete" variant="ghost" onClick={act(handlers.remove)}>Delete</Button>
                    </>
                ) : (
                    <Button icon="schedule" variant="secondary" onClick={act(handlers.notToday)}>Not today</Button>
                )}
            </div>
        </Sheet>
    );
}

/** "Behind today?": a lighter list from local rules, with an optional AI suggestion on tap. */
export function BehindSheet(props: BehindProps) {
    return (
        <Sheet open={props.open} onClose={props.onClose} title="Behind today?">
            <BehindBody {...props} />
        </Sheet>
    );
}

interface BehindProps {
    open: boolean;
    onClose: () => void;
    cards: TodayCard[];
    energy: 'low' | 'normal';
    topicsForAi: { id: string; name: string; subject: string }[];
    dailyMinutes: number;
    daysToExam: number | null;
    onSetEnergy: (e: 'low' | 'normal') => void;
    onAddSuggestion: (items: { topicId: string; minutes: number }[]) => void;
}

function BehindBody({ onClose, cards, energy, topicsForAi, dailyMinutes, daysToExam, onSetEnergy, onAddSuggestion }: BehindProps) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [note, setNote] = useState<string | null>(null);
    const [items, setItems] = useState<{ topicId: string; minutes: number; reason: string }[]>([]);
    const lighter = simplify(cards);
    const ask = async () => {
        setBusy(true);
        setError(null);
        try {
            const res = await aiSuggestPlan({ topics: topicsForAi, dailyMinutes, daysToExam, energy: 'low' });
            setItems(res.items);
            setNote(res.note || null);
            if (res.items.length === 0) setError('AI had no suggestion. The lighter list above still works.');
        } catch (e) {
            setError(aiErrorMessage(e));
        } finally {
            setBusy(false);
        }
    };
    const nameOf = (id: string) => topicsForAi.find(t => t.id === id)?.name ?? id;
    return (
            <div className="flex flex-col gap-4">
                <p className="text-base text-muted">
                    A lighter day is fine. Reviews stay first, the time per item is halved and the list shrinks to three.
                </p>
                {lighter.length ? (
                    <ul className="flex flex-col divide-y divide-border rounded-control border border-border px-3">
                        {lighter.map(c => (
                            <li key={c.key} className="flex min-h-11 items-center justify-between gap-3 py-2">
                                <span className="min-w-0 truncate text-base text-text">{c.title}</span>
                                <span className="shrink-0 text-sm text-muted">{c.minutes} min</span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-base text-muted">Nothing is planned yet, so there is nothing to lighten.</p>
                )}
                {energy === 'low' ? (
                    <Button variant="secondary" icon="undo" onClick={() => { onSetEnergy('normal'); onClose(); }}>Back to a normal day</Button>
                ) : (
                    <Button icon="spa" onClick={() => { onSetEnergy('low'); onClose(); }}>Simplify today</Button>
                )}
                {topicsForAi.length ? (
                    <div className="flex flex-col gap-2 border-t border-border pt-4">
                        <p className="text-sm text-muted">Optional: ask AI for a light plan.</p>
                        <AiGate sends="topic names and counts only">
                            <Button variant="secondary" icon="auto_awesome" loading={busy} onClick={() => void ask()}>Ask AI</Button>
                        </AiGate>
                        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
                        {note ? <p className="text-sm text-text">{note}</p> : null}
                        {items.length ? (
                            <>
                                <ul className="flex flex-col gap-1">
                                    {items.map(i => (
                                        <li key={i.topicId} className="text-base text-text">
                                            {nameOf(i.topicId)} <span className="text-sm text-muted">{i.minutes} min. {i.reason}</span>
                                        </li>
                                    ))}
                                </ul>
                                <div className="flex gap-2">
                                    <Button onClick={() => { onAddSuggestion(items); onClose(); }}>Add to today</Button>
                                    <Button variant="ghost" onClick={() => setItems([])}>Dismiss</Button>
                                </div>
                            </>
                        ) : null}
                    </div>
                ) : null}
            </div>
    );
}

export interface TaskFormValues {
    title: string;
    minutes: number;
    when: 'today' | 'tomorrow' | 'backlog';
    subject: string;
    topicId: string | null;
}

const WHEN_OPTIONS = [
    { value: 'today', label: 'Today' },
    { value: 'tomorrow', label: 'Tomorrow' },
    { value: 'backlog', label: 'Backlog' },
] as const;

interface TaskFormProps {
    open: boolean;
    onClose: () => void;
    /** Task being edited; null to add. */
    task: PlannerTask | null;
    todayKey: string;
    topics: FlatTopic[];
    onSave: (values: TaskFormValues) => Promise<boolean>;
    defaultWhen?: TaskFormValues['when'];
}

/** Add or edit one task. Quick text fills the form with a local parser; AI runs only on tap. */
export function TaskFormSheet(props: TaskFormProps) {
    return (
        <Sheet open={props.open} onClose={props.onClose} title={props.task ? 'Edit task' : 'Add task'}>
            <TaskFormBody {...props} />
        </Sheet>
    );
}

function TaskFormBody({ onClose, task, todayKey, topics, onSave, defaultWhen = 'today' }: TaskFormProps) {
    const [quick, setQuick] = useState('');
    const [title, setTitle] = useState(task?.title ?? '');
    const [minutes, setMinutes] = useState(String(task?.minutes ?? 30));
    const [when, setWhen] = useState<TaskFormValues['when']>(
        task ? (task.list === 'backlog' ? 'backlog' : task.dateKey && task.dateKey > todayKey ? 'tomorrow' : 'today') : defaultWhen,
    );
    const [subject, setSubject] = useState(task?.subject ?? '');
    const [topicId, setTopicId] = useState(task?.topicId ?? '');
    const [message, setMessage] = useState<string | null>(null);
    const [aiBusy, setAiBusy] = useState(false);
    const [saving, setSaving] = useState(false);
    const apply = (p: { title: string; minutes: number; dateKey: string | null; subject: string }) => {
        setTitle(p.title);
        setMinutes(String(p.minutes));
        setSubject(p.subject === 'General' ? '' : p.subject);
        setWhen(!p.dateKey || p.dateKey <= todayKey ? 'today' : 'tomorrow');
    };
    const fillLocal = () => {
        const parsed = parseTaskLocal(quick, todayKey);
        if (parsed) {
            apply(parsed);
            setMessage('Filled from your text. Check it, then add.');
        } else {
            setMessage('Could not read a day or time from that. Use AI to read it, or fill the fields below.');
        }
    };
    const fillAi = async () => {
        setAiBusy(true);
        setMessage(null);
        try {
            apply(await aiParseTask(quick, todayKey));
            setMessage('AI filled the form. Check it, then add.');
        } catch (e) {
            setMessage(aiErrorMessage(e));
        } finally {
            setAiBusy(false);
        }
    };
    const submit = async () => {
        const n = Number(minutes);
        if (!title.trim()) return setMessage('Give the task a title.');
        if (!Number.isFinite(n) || n < 1 || n > 720) return setMessage('Minutes must be between 1 and 720.');
        setSaving(true);
        const ok = await onSave({ title: title.trim(), minutes: n, when, subject: subject.trim(), topicId: topicId || null });
        setSaving(false);
        if (ok) onClose();
    };
    const bySubject = new Map<string, FlatTopic[]>();
    for (const t of topics) bySubject.set(t.subjectName, [...(bySubject.get(t.subjectName) ?? []), t]);
    return (
            <form
                className="flex flex-col gap-4"
                onSubmit={e => {
                    e.preventDefault();
                    void submit();
                }}
            >
                {!task ? (
                    <Field label="Quick add" htmlFor="pl-quick" hint='For example "tomorrow 30m polity". Read on your device.'>
                        <div className="flex gap-2">
                            <input id="pl-quick" className={INPUT_CLASS} value={quick} onChange={e => setQuick(e.target.value)} maxLength={200} />
                            <Button type="button" variant="secondary" disabled={!quick.trim()} onClick={fillLocal}>Fill</Button>
                        </div>
                        {message && /read a day|Use AI/.test(message) ? (
                            <div className="mt-2">
                                <AiGate sends="the quick-add text and today's date">
                                    <Button type="button" variant="secondary" icon="auto_awesome" loading={aiBusy} onClick={() => void fillAi()}>
                                        Use AI
                                    </Button>
                                </AiGate>
                            </div>
                        ) : null}
                    </Field>
                ) : null}
                <Field label="Title" htmlFor="pl-title">
                    <input id="pl-title" className={INPUT_CLASS} value={title} onChange={e => setTitle(e.target.value)} maxLength={200} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Minutes" htmlFor="pl-min">
                        <input id="pl-min" className={INPUT_CLASS} inputMode="numeric" value={minutes} onChange={e => setMinutes(e.target.value.replace(/\D/g, ''))} />
                    </Field>
                    <Field label="Subject" htmlFor="pl-subject">
                        <input id="pl-subject" className={INPUT_CLASS} value={subject} onChange={e => setSubject(e.target.value)} maxLength={80} />
                    </Field>
                </div>
                <div className="space-y-1.5">
                    <span className="block text-sm font-semibold text-text">When</span>
                    <Segmented aria-label="When" options={WHEN_OPTIONS} value={when} onChange={setWhen} className="w-full" />
                </div>
                {topics.length ? (
                    <Field label="Syllabus topic (optional)" htmlFor="pl-topic" hint="Linking it updates your syllabus progress when you finish.">
                        <select
                            id="pl-topic"
                            className={INPUT_CLASS}
                            value={topicId}
                            onChange={e => {
                                setTopicId(e.target.value);
                                const hit = topics.find(t => t.topic.id === e.target.value);
                                if (hit) {
                                    if (!title.trim()) setTitle(hit.topic.name);
                                    setSubject(hit.subjectName);
                                }
                            }}
                        >
                            <option value="">Not linked</option>
                            {[...bySubject.entries()].map(([name, list]) => (
                                <optgroup key={name} label={name}>
                                    {list.map(t => <option key={t.topic.id} value={t.topic.id}>{t.topic.name}</option>)}
                                </optgroup>
                            ))}
                        </select>
                    </Field>
                ) : null}
                {message ? <p role="status" className="text-sm text-muted">{message}</p> : null}
                <Button type="submit" size="lg" loading={saving}>{task ? 'Save' : 'Add task'}</Button>
            </form>
    );
}

/** Daily study time used for the Today cap. */
export function DailyTimeSheet({ open, onClose, minutes, onSave }: {
    open: boolean;
    onClose: () => void;
    minutes: number;
    onSave: (minutes: number) => void;
}) {
    const choices = [60, 90, 120, 180, 240, 360];
    return (
        <Sheet open={open} onClose={onClose} title="Daily study time">
            <div className="flex flex-col gap-3">
                <p className="text-base text-muted">Today fills up to this much time. Change it any day.</p>
                <div className="grid grid-cols-3 gap-2">
                    {choices.map(m => (
                        <Button key={m} variant={m === minutes ? 'primary' : 'secondary'} onClick={() => { onSave(m); onClose(); }}>
                            {m < 120 || m % 60 ? `${m} min` : `${m / 60} h`}
                        </Button>
                    ))}
                </div>
            </div>
        </Sheet>
    );
}
