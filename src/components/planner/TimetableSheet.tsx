'use client';
import { useState } from 'react';
import { Field, INPUT_CLASS } from '@/components/exams/ui';
import { dayLabel } from '@/components/today/helpers';
import { Button, Sheet } from '@/design-kit/ui';
import type { FlatTopic } from '@/domain/exam/selectors';
import { tasksFromProposal, toProposal, type ProposalRow } from '@/domain/planner/timetable';
import { aiErrorMessage } from '@/services/geminiService';
import { MAX_PACK_TOPICS, aiReadTimetable } from '@/services/plannerAi';
import { addPlannerTask } from '@/db';
import { AiGate } from './AiGate';
import type { PlannerApi } from './usePlanner';
const MAX_TEXT = 3000;
interface Props {
    open: boolean;
    onClose: () => void;
    examId: string | null;
    flat: FlatTopic[];
    todayKey: string;
    run: PlannerApi['run'];
}
/** Paste a coaching timetable or syllabus text. AI maps it to syllabus topics; the user keeps, edits or drops rows. */
export function TimetableSheet(props: Props) {
    return (
        <Sheet open={props.open} onClose={props.onClose} title="Import a timetable">
            <TimetableBody {...props} />
        </Sheet>
    );
}
function TimetableBody({ onClose, examId, flat, todayKey, run }: Props) {
    const [text, setText] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [rows, setRows] = useState<ProposalRow[] | null>(null);
    const nameOf = (id: string) => flat.find(f => f.topic.id === id)?.topic.name ?? id;
    const read = async () => {
        setBusy(true);
        setError(null);
        try {
            const entries = await aiReadTimetable({
                text,
                topics: flat.map(f => ({ id: f.topic.id, name: f.topic.name, subject: f.subjectName })),
                today: todayKey,
            });
            setRows(toProposal(entries));
            if (entries.length === 0) setError('No lines matched your syllabus. Try a shorter or clearer text.');
        } catch (e) {
            setError(aiErrorMessage(e));
        } finally {
            setBusy(false);
        }
    };
    const patch = (i: number, change: Partial<ProposalRow>) => setRows(cur => cur && cur.map((r, j) => (j === i ? { ...r, ...change } : r)));
    const kept = rows?.filter(r => r.include).length ?? 0;
    const accept = async () => {
        if (!rows || !examId) return;
        const tasks = tasksFromProposal(rows, flat, examId, todayKey);
        const ok = await run(async () => {
            for (const t of tasks) await addPlannerTask(t);
        }, `Added ${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}`);
        if (ok) onClose();
    };
    if (!examId) {
        return <p className="text-base text-muted">Pick your exam first, so the timetable can be matched to your syllabus.</p>;
    }
    return (
        <div className="flex flex-col gap-4">
            <p className="text-base text-muted">
                Paste what your coach or syllabus lists. AI proposes tasks that match your syllabus topics. Nothing is added until you accept.
            </p>
            <AiGate sends={`your pasted text and up to ${MAX_PACK_TOPICS} topic names`}>
                <Field label="Timetable or syllabus text" htmlFor="pl-tt-text" hint="Do not paste names, phone numbers or other personal details.">
                    <textarea
                        id="pl-tt-text"
                        className={`${INPUT_CLASS} min-h-32 py-2`}
                        value={text}
                        maxLength={MAX_TEXT}
                        onChange={e => setText(e.target.value)}
                    />
                </Field>
                <Button icon="auto_awesome" loading={busy} disabled={!text.trim()} onClick={() => void read()}>Read with AI</Button>
            </AiGate>
            {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
            {rows?.length ? (
                <div className="flex flex-col gap-2" role="group" aria-label="Proposed tasks">
                    <h3 className="text-base font-bold text-text">Proposed tasks</h3>
                    <ul className="flex flex-col divide-y divide-border">
                        {rows.map((r, i) => (
                            <li key={`${r.dateKey}-${r.topicId}-${i}`} className="flex min-h-14 items-center gap-2 py-1">
                                <label className="flex min-h-11 min-w-11 items-center justify-center">
                                    <input
                                        type="checkbox"
                                        className="size-6 accent-primary"
                                        checked={r.include}
                                        aria-label={`Keep ${nameOf(r.topicId)} on ${dayLabel(r.dateKey)}`}
                                        onChange={e => patch(i, { include: e.target.checked })}
                                    />
                                </label>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-base font-medium text-text">{nameOf(r.topicId)}</p>
                                    <p className="text-sm text-muted">{r.dateKey < todayKey ? 'Today' : dayLabel(r.dateKey)}</p>
                                </div>
                                <div className="w-20 shrink-0">
                                    <input
                                        aria-label={`Minutes for ${nameOf(r.topicId)}`}
                                        className={`${INPUT_CLASS} text-center`}
                                        inputMode="numeric"
                                        value={String(r.minutes)}
                                        onChange={e => patch(i, { minutes: Math.min(240, Math.max(5, Number(e.target.value.replace(/\D/g, '')) || 5)) })}
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                    <div className="flex gap-2">
                        <Button disabled={kept === 0} onClick={() => void accept()}>Add {kept} {kept === 1 ? 'task' : 'tasks'}</Button>
                        <Button variant="ghost" onClick={() => setRows(null)}>Discard</Button>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
