'use client';

import { useId, type ReactNode } from 'react';
import { Button, cx, FOCUS_RING } from '@/design-kit/ui';
import type { ExamPack, Paper, Stage, Subject, Topic } from '@/domain/exam/schema';
import { Field, INPUT_CLASS } from './ui';

const MODES: readonly Paper['mode'][] = ['objective', 'descriptive', 'mixed', 'interview', 'physical', 'skill', 'other'];

function TextField({ label, value, onChange, type = 'text', maxLength }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    type?: 'text' | 'url' | 'date';
    maxLength?: number;
}) {
    const id = useId();
    return (
        <Field label={label} htmlFor={id}>
            <input id={id} type={type} className={INPUT_CLASS} value={value} maxLength={maxLength} onChange={e => onChange(e.target.value)} />
        </Field>
    );
}

function NumberField({ label, value, onChange, min, step }: {
    label: string;
    value: number | null;
    onChange: (value: number | null) => void;
    min: number;
    step: number | 'any';
}) {
    const id = useId();
    return (
        <Field label={label} htmlFor={id}>
            <input
                id={id} type="number" min={min} step={step} className={INPUT_CLASS} value={value ?? ''}
                onChange={e => onChange(e.target.value === '' ? null : e.target.valueAsNumber)}
            />
        </Field>
    );
}

function EditList<T extends { id: string; name: string }>({ kind, items, onChange, create, render }: {
    kind: 'stage' | 'paper' | 'subject' | 'topic';
    items: T[];
    onChange: (items: T[]) => void;
    create: () => T;
    render: (item: T, update: (next: T) => void) => ReactNode;
}) {
    return (
        <div className="space-y-2">
            {items.map(item => (
                <details key={item.id} className="rounded-control border border-border">
                    <summary className={cx('min-h-11 cursor-pointer px-3 py-2 font-semibold break-words', FOCUS_RING)}>
                        {item.name.trim() || `New ${kind}`}
                    </summary>
                    <div className="space-y-3 border-t border-border p-2 sm:p-3">
                        {render(item, next => onChange(items.map(row => row.id === item.id ? next : row)))}
                        <Button variant="ghost" className="text-danger" onClick={() => onChange(items.filter(row => row.id !== item.id))}>
                            Remove {kind}
                        </Button>
                    </div>
                </details>
            ))}
            <Button variant="secondary" icon="add" onClick={() => onChange([...items, create()])}>Add {kind}</Button>
        </div>
    );
}

function TopicEditor({ topic, update }: { topic: Topic; update: (topic: Topic) => void }) {
    const id = useId();
    return (
        <>
            <TextField label="Topic name" value={topic.name} onChange={name => update({ ...topic, name })} />
            <Field label="Subtopics (one per line)" htmlFor={id}>
                <textarea
                    id={id} className={cx(INPUT_CLASS, 'py-2')} rows={3}
                    value={topic.subtopics.join('\n')} onChange={e => update({ ...topic, subtopics: e.target.value.split('\n') })}
                />
            </Field>
        </>
    );
}

function SubjectEditor({ subject, update }: { subject: Subject; update: (subject: Subject) => void }) {
    return (
        <>
            <TextField label="Subject name" value={subject.name} onChange={name => update({ ...subject, name })} />
            <EditList<Topic>
                kind="topic" items={subject.topics} onChange={topics => update({ ...subject, topics })}
                create={() => ({ id: `custom-${crypto.randomUUID()}`, name: '', tags: [], subtopics: [] })}
                render={(topic, change) => <TopicEditor topic={topic} update={change} />}
            />
        </>
    );
}

function PaperEditor({ paper, update }: { paper: Paper; update: (paper: Paper) => void }) {
    const id = useId();
    return (
        <>
            <TextField label="Paper name" value={paper.name} onChange={name => update({ ...paper, name })} />
            <div className="grid gap-3 sm:grid-cols-3">
                <NumberField label="Marks" min={0} step="any" value={paper.marks} onChange={marks => update({ ...paper, marks })} />
                <NumberField label="Minutes" min={0} step="any" value={paper.durationMin} onChange={durationMin => update({ ...paper, durationMin })} />
                <NumberField label="Questions" min={1} step={1} value={paper.questions} onChange={questions => update({ ...paper, questions })} />
            </div>
            <TextField label="Negative marking" value={paper.negativeMarking ?? ''} onChange={negativeMarking => update({ ...paper, negativeMarking })} />
            <Field label="Paper format" htmlFor={id}>
                <select id={id} className={INPUT_CLASS} value={paper.mode} onChange={e => {
                    const mode = MODES.find(value => value === e.target.value);
                    if (mode) update({ ...paper, mode });
                }}>
                    {MODES.map(mode => <option key={mode} value={mode}>{mode}</option>)}
                </select>
            </Field>
            <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={paper.qualifying} onChange={e => update({ ...paper, qualifying: e.target.checked })} />
                Qualifying only
            </label>
            <EditList<Subject>
                kind="subject" items={paper.subjects} onChange={subjects => update({ ...paper, subjects })}
                create={() => ({ id: crypto.randomUUID(), name: '', topics: [] })}
                render={(subject, change) => <SubjectEditor subject={subject} update={change} />}
            />
        </>
    );
}

function StageEditor({ stage, update }: { stage: Stage; update: (stage: Stage) => void }) {
    return (
        <>
            <TextField label="Stage name" value={stage.name} onChange={name => update({ ...stage, name })} />
            <TextField label="Short stage label (optional)" maxLength={16} value={stage.shortName ?? ''} onChange={shortName => update({ ...stage, shortName })} />
            <EditList<Paper>
                kind="paper" items={stage.papers} onChange={papers => update({ ...stage, papers })}
                create={() => ({
                    id: crypto.randomUUID(), name: '', marks: null, durationMin: null, questions: null,
                    negativeMarking: null, qualifying: false, mode: 'other', subjects: [],
                })}
                render={(paper, change) => <PaperEditor paper={paper} update={change} />}
            />
        </>
    );
}

export function ExamEditFields({ draft, onChange, date, onDateChange }: {
    draft: ExamPack;
    onChange: (draft: ExamPack) => void;
    date: string;
    onDateChange: (date: string) => void;
}) {
    return (
        <>
            <TextField label="Exam or goal name" value={draft.name} onChange={name => onChange({ ...draft, name })} />
            <TextField label="Short exam name" maxLength={24} value={draft.shortName} onChange={shortName => onChange({ ...draft, shortName })} />
            <TextField label="Conducting body or field" value={draft.body} onChange={body => onChange({ ...draft, body })} />
            <TextField label="Official website (optional)" type="url" value={draft.officialSite ?? ''} onChange={officialSite => onChange({ ...draft, officialSite })} />
            <TextField label="Exam date (optional)" type="date" value={date} onChange={onDateChange} />
            <section aria-label="Syllabus stages" className="space-y-2">
                <h3 className="font-bold">Syllabus stages</h3>
                <p className="text-sm text-muted">Open a stage, paper, or subject to edit what it contains.</p>
                <EditList<Stage>
                    kind="stage" items={draft.stages} onChange={stages => onChange({ ...draft, stages })}
                    create={() => ({ id: crypto.randomUUID(), name: '', papers: [] })}
                    render={(stage, change) => <StageEditor stage={stage} update={change} />}
                />
            </section>
        </>
    );
}
