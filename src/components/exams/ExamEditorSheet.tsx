'use client';

import { useEffect, useRef, useState } from 'react';
import { AiKeyTestModal } from '@/components/settings/AiKeyTestModal';
import { saveExamEdits } from '@/db';
import type { Target } from '@/db/types';
import { Button, Sheet, useToast } from '@/design-kit/ui';
import type { ExamPack } from '@/domain/exam/schema';
import { flattenTopics } from '@/domain/exam/selectors';
import { mergeResearchDraft } from '@/domain/exam/syllabusDraft';
import { useGeminiKey } from '@/services/ai/useGeminiKey';
import { researchExamPackWithAi, type ExamResearchFeedback, type ResearchedExamResult } from '@/services/geminiService';
import { ExamEditFields } from './ExamEditFields';
import { errorMessage, formatDateKey } from './helpers';
import { Field, INPUT_CLASS } from './ui';

export interface ExamEditorTarget {
    pack: ExamPack;
    target: Pick<Target, 'id' | 'dateOverride'>;
}

type Mode = 'research' | 'manual';

const ISSUES: readonly ExamResearchFeedback['issue'][] = ['Incorrect details', 'Incomplete syllabus'];

export function ExamEditorButton({ pack, target, mode, primary, children }: ExamEditorTarget & {
    mode: Mode;
    primary?: boolean;
    children: string;
}) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button variant={primary ? 'primary' : 'secondary'} icon={mode === 'research' ? 'auto_awesome' : 'edit'} onClick={() => setOpen(true)}>
                {children}
            </Button>
            {open ? <ExamEditorSheet pack={pack} target={target} mode={mode} onClose={() => setOpen(false)} /> : null}
        </>
    );
}

export function ExamEditorSheet({ pack, target, mode, onClose }: ExamEditorTarget & { mode: Mode; onClose: () => void }) {
    const toast = useToast();
    const { hasKey } = useGeminiKey();
    const [keyModal, setKeyModal] = useState(false);
    const [original] = useState(pack);
    const [originalTarget] = useState(target);
    const [draft, setDraft] = useState(pack);
    const [date, setDate] = useState(originalTarget.dateOverride ?? '');
    const [editing, setEditing] = useState(mode === 'manual');
    const [result, setResult] = useState<ResearchedExamResult | null>(null);
    const [issue, setIssue] = useState<ExamResearchFeedback['issue'] | undefined>();
    const [notes, setNotes] = useState('');
    const [busy, setBusy] = useState<'research' | 'save' | null>(null);
    const [error, setError] = useState<string | null>(null);
    const request = useRef<AbortController | null>(null);
    useEffect(() => () => request.current?.abort(), []);

    const generate = async () => {
        if (busy) return;
        if (issue && !notes.trim()) {
            setError('Describe what is incorrect or missing so Gemini can revise the research.');
            return;
        }
        const controller = new AbortController();
        request.current = controller;
        setBusy('research');
        setError(null);
        try {
            const next = await researchExamPackWithAi(original.id, original.name, {
                feedback: issue ? { issue, notes: notes.trim() } : undefined,
                previous: result ?? undefined,
                signal: controller.signal,
            });
            if (controller.signal.aborted) return;
            setDraft(mergeResearchDraft(original, next.pack));
            setDate(originalTarget.dateOverride ?? '');
            setResult(next);
            setIssue(undefined);
            setNotes('');
        } catch (err) {
            if (!controller.signal.aborted) setError(errorMessage(err));
        } finally {
            if (!controller.signal.aborted) setBusy(null);
            request.current = null;
        }
    };

    const save = async () => {
        if (busy) return;
        setBusy('save');
        setError(null);
        try {
            await saveExamEdits(original, draft, originalTarget, date || null);
            toast.show('Exam and syllabus saved.', 'success');
            onClose();
        } catch (err) {
            setError(errorMessage(err));
            setBusy(null);
        }
    };

    const close = () => {
        if (busy === 'save') return;
        request.current?.abort();
        onClose();
    };
    const edit = () => {
        setError(null);
        setEditing(true);
    };
    const ids = new Set(flattenTopics(draft).map(item => item.topic.id));
    const originalIds = new Set(flattenTopics(original).map(item => item.topic.id));
    const added = [...ids].filter(id => !originalIds.has(id)).length;
    const removed = [...originalIds].filter(id => !ids.has(id)).length;
    const suggestedDate = result?.suggestedDate;

    return (
        <>
            <Sheet open onClose={close} title={`${editing ? 'Edit syllabus' : 'Review AI research'}: ${original.shortName}`}>
                {editing ? (
                    <form noValidate className="space-y-4" onSubmit={e => { e.preventDefault(); void save(); }}>
                        <fieldset disabled={busy !== null} className="space-y-4">
                            <p className="text-sm text-muted">
                                Changes stay in this draft until you save. Editing a topic keeps its progress and review date.
                            </p>
                            <ExamEditFields draft={draft} onChange={setDraft} date={date} onDateChange={setDate} />
                            {removed > 0 ? (
                                <p role="status" className="rounded-control bg-warning/15 p-3 text-sm text-text">
                                    Saving removes {removed} {removed === 1 ? 'topic' : 'topics'} from this syllabus and its review queue.
                                    Past study sessions stay in your history.
                                </p>
                            ) : null}
                        </fieldset>
                        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
                        <div className="flex flex-wrap justify-end gap-2">
                            <Button variant="secondary" disabled={busy !== null} onClick={close}>Discard changes</Button>
                            <Button type="submit" loading={busy === 'save'}>Save changes</Button>
                        </div>
                    </form>
                ) : (
                    <div className="space-y-4">
                        <p className="text-sm text-muted">
                            Review the draft before applying it. AI refreshes keep existing topics and progress, and add suggestions
                            or fill in missing details. Differently named topics are treated as new. To rename or remove a topic, edit it by hand.
                        </p>
                        {result ? (
                            <>
                                <p role="status" className="rounded-control bg-surface-2 p-3 text-sm">
                                    {added === 1 ? '1 new topic' : `${added} new topics`} in this draft.{' '}
                                    {result.pack.sources.length > 0
                                        ? 'Web references are available below. Check them against the official notice.'
                                        : 'No web references were returned. Check the suggestions independently.'}
                                </p>
                                <DraftPreview pack={draft} />
                                {result.pack.sources.length > 0 ? (
                                    <details className="text-sm">
                                        <summary className="min-h-11 cursor-pointer py-2 font-semibold">Web references for this draft</summary>
                                        <ul className="list-disc space-y-2 pl-5">
                                            {result.pack.sources.map(source => (
                                                <li key={source.url}>
                                                    <a href={source.url} target="_blank" rel="noopener noreferrer" className="break-words text-primary underline">
                                                        {source.title}
                                                    </a>
                                                </li>
                                            ))}
                                        </ul>
                                    </details>
                                ) : null}
                                {suggestedDate && suggestedDate !== originalTarget.dateOverride ? (
                                    <label className="flex items-start gap-2 rounded-control border border-border p-3 text-sm">
                                        <input
                                            type="checkbox" className="mt-1" disabled={busy !== null || Boolean(issue)}
                                            checked={date === suggestedDate}
                                            onChange={e => setDate(e.target.checked ? suggestedDate : originalTarget.dateOverride ?? '')}
                                        />
                                        <span>
                                            Use the suggested exam date: {formatDateKey(suggestedDate)}
                                            {originalTarget.dateOverride ? ` instead of ${formatDateKey(originalTarget.dateOverride)}` : ''}
                                        </span>
                                    </label>
                                ) : null}
                            </>
                        ) : null}
                        <form className="space-y-3" onSubmit={e => { e.preventDefault(); void generate(); }}>
                            <fieldset disabled={busy !== null} className="space-y-3">
                                {(result || original.origin === 'researched') ? (
                                    <Field label="Flag the research (optional)" htmlFor="exam-research-issue">
                                        <select
                                            id="exam-research-issue" className={INPUT_CLASS} value={issue ?? ''}
                                            onChange={e => setIssue(ISSUES.find(value => value === e.target.value))}
                                        >
                                            <option value="">No issue selected</option>
                                            {ISSUES.map(value => <option key={value} value={value}>{value}</option>)}
                                        </select>
                                    </Field>
                                ) : null}
                                {issue ? (
                                    <Field label="What should Gemini fix or add?" htmlFor="exam-research-notes">
                                        <textarea
                                            id="exam-research-notes" className={`${INPUT_CLASS} py-2`} rows={3} maxLength={1500}
                                            value={notes} onChange={e => setNotes(e.target.value)}
                                            placeholder="For example: include the optional paper from the latest notification."
                                        />
                                    </Field>
                                ) : null}
                                <p className="text-xs text-muted">
                                    Generating sends the exam name, any feedback you enter, and the previous AI draft if revising to Gemini.
                                </p>
                            </fieldset>
                            {hasKey ? (
                                <Button type="submit" icon="auto_awesome" variant="secondary" disabled={busy === 'save'} loading={busy === 'research'}>
                                    {issue ? 'Revise with feedback' : result ? 'Generate another draft' : 'Generate draft'}
                                </Button>
                            ) : (
                                <Button variant="secondary" icon="bolt" onClick={() => setKeyModal(true)}>Add &amp; test Gemini key</Button>
                            )}
                        </form>
                        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
                        <div className="flex flex-wrap justify-end gap-2">
                            <Button variant="secondary" disabled={busy === 'save'} onClick={close}>Keep current syllabus</Button>
                            <Button variant="secondary" disabled={busy !== null} onClick={edit}>{result ? 'Edit draft by hand' : 'Edit syllabus by hand'}</Button>
                            {result ? (
                                <Button disabled={Boolean(issue) || busy === 'research'} loading={busy === 'save'} onClick={() => void save()}>
                                    Apply reviewed draft
                                </Button>
                            ) : null}
                        </div>
                    </div>
                )}
            </Sheet>
            <AiKeyTestModal open={keyModal} onClose={() => setKeyModal(false)} onSaved={() => setKeyModal(false)} />
        </>
    );
}

function DraftPreview({ pack }: { pack: ExamPack }) {
    return (
        <section className="space-y-2 rounded-control border border-border p-3" aria-label="Draft syllabus">
            <h3 className="font-bold">Draft syllabus</h3>
            <p className="text-sm break-words">{pack.name} ({pack.shortName}) · {pack.body}</p>
            {pack.officialSite ? <p className="break-all text-sm text-muted">{pack.officialSite}</p> : null}
            {pack.stages.map(stage => (
                <details key={stage.id} className="rounded-control bg-surface-2 p-2 text-sm">
                    <summary className="min-h-11 cursor-pointer py-2 font-semibold">{stage.name}</summary>
                    {stage.papers.map(paper => (
                        <details key={paper.id} className="ml-2 border-t border-border">
                            <summary className="min-h-11 cursor-pointer py-2 font-semibold">{paper.name}</summary>
                            <p className="text-muted">
                                {[paper.mode, paper.qualifying ? 'qualifying only' : null,
                                    paper.marks !== null ? `${paper.marks} marks` : null,
                                    paper.durationMin !== null ? `${paper.durationMin} min` : null,
                                    paper.questions !== null ? `${paper.questions} questions` : null,
                                    paper.negativeMarking ? `negative marking: ${paper.negativeMarking}` : null,
                                ].filter(Boolean).join(' · ')}
                            </p>
                            {paper.subjects.map(subject => (
                                <div key={subject.id} className="mt-2">
                                    <p className="font-semibold">{subject.name}</p>
                                    <ul className="list-disc pl-5">
                                        {subject.topics.map(topic => (
                                            <li key={topic.id}>{topic.name}{topic.subtopics.length ? `: ${topic.subtopics.join('; ')}` : ''}</li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </details>
                    ))}
                </details>
            ))}
        </section>
    );
}
