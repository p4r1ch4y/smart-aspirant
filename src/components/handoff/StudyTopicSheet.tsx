'use client';

import { useMemo, useRef, useState } from 'react';
import { Button, Segmented, Sheet, cx, FOCUS_RING, useToast } from '@/design-kit/ui';
import { markTopicReviewed, removeCustomTopicFromExam, setTopicConfidence, setTopicStatus, useTopicProgress } from '@/db';
import type { TopicStatus } from '@/db/types';
import { isReviewDue, nextReviewDate } from '@/domain/exam/revision';
import type { ExamPack } from '@/domain/exam/schema';
import type { FlatTopic } from '@/domain/exam/selectors';
import { formatDateKey } from '@/domain/planner/profileBridge';
import { toLocalDateKey } from '@/utils/date';
import { copyToClipboard, downloadTextFile, openExternal } from './browser';
import {
    GEMINI_URL, NOTEBOOKLM_URL, buildGeminiPrompt, buildNotebookPack, buildTopicContext,
    focusHref, notebookFileName,
} from './prompt';
import { STATUS_META, STATUS_ORDER } from './status';

export interface StudyTopicSheetProps {
    open: boolean;
    onClose: () => void;
    pack: ExamPack;
    item: FlatTopic | null;
}

/** Hand-off sheet: learn a topic in Gemini or NotebookLM, set status and confidence, log a session. */
export function StudyTopicSheet({ open, onClose, pack, item }: StudyTopicSheetProps) {
    return (
        <Sheet open={open && item !== null} onClose={onClose} title="Study this topic">
            {item ? <SheetBody pack={pack} item={item} onClose={onClose} /> : null}
        </Sheet>
    );
}

function SheetBody({ pack, item, onClose }: { pack: ExamPack; item: FlatTopic; onClose: () => void }) {
    const toast = useToast();
    const progress = useTopicProgress(pack.id);
    const row = progress?.get(item.topic.id);
    const status: TopicStatus = row?.status ?? 'not-started';
    const confidence = row?.confidence ?? null;
    const todayKey = toLocalDateKey();
    const reviewDue = isReviewDue(row, todayKey);
    const isCustomTopic = item.topic.id.startsWith('custom-');
    const ctx = useMemo(() => buildTopicContext(pack, item), [pack, item]);
    const prompt = useMemo(() => buildGeminiPrompt(ctx), [ctx]);
    const [manualCopy, setManualCopy] = useState(false);
    const areaRef = useRef<HTMLTextAreaElement>(null);

    const fail = (e: unknown) => toast.show(e instanceof Error ? e.message : 'Could not save. Try again.', 'danger');

    const learnWithGemini = async () => {
        // Start the copy and open the tab in the same click so browsers keep the user gesture.
        const copying = copyToClipboard(prompt);
        openExternal(GEMINI_URL);
        if (await copying) {
            setManualCopy(false);
            toast.show('Prompt copied. Paste it into Gemini and pick Guided Learning.', 'success');
        } else {
            setManualCopy(true);
            toast.show('Could not copy automatically. Select the prompt in this sheet and copy it.', 'info');
            setTimeout(() => areaRef.current?.select(), 50);
        }
    };

    const studyInNotebook = () => {
        try {
            downloadTextFile(notebookFileName(ctx.examId, ctx.topicName), buildNotebookPack(ctx, toLocalDateKey()));
        } catch (e) {
            fail(e);
            return;
        }
        openExternal(NOTEBOOKLM_URL);
        toast.show('Source pack downloaded. In NotebookLM, add the file as a source.', 'success');
    };

    return (
        <div className="space-y-5">
            <div>
                <p className="text-sm text-muted">
                    {ctx.examShortName} / {ctx.paperName} / {ctx.subjectName}
                </p>
                <h3 className="text-xl font-bold leading-7">{ctx.topicName}</h3>
                {ctx.subtopics.length > 0 ? (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                        {ctx.subtopics.map(s => (
                            <li key={s}>{s}</li>
                        ))}
                    </ul>
                ) : null}
            </div>

            <section aria-label="Progress" className="space-y-3">
                <Segmented
                    aria-label="Topic status"
                    value={status}
                    onChange={s => void setTopicStatus(pack.id, item.topic.id, s).catch(fail)}
                    options={STATUS_ORDER.map(s => ({ value: s, label: STATUS_META[s].label, icon: STATUS_META[s].icon }))}
                    className="w-full"
                />
                <div role="group" aria-label="Confidence" className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">Confidence</span>
                    {([1, 2, 3, 4, 5] as const).map(n => (
                        <button
                            key={n}
                            type="button"
                            aria-pressed={confidence === n}
                            aria-label={`Confidence ${n} of 5`}
                            onClick={() => void setTopicConfidence(pack.id, item.topic.id, confidence === n ? null : n).catch(fail)}
                            className={cx(
                                'size-11 rounded-control border text-base font-semibold',
                                FOCUS_RING,
                                confidence === n ? 'border-primary bg-primary/15 text-primary' : 'border-border bg-surface text-text',
                            )}
                        >
                            {n}
                        </button>
                    ))}
                </div>
                <p className="text-xs text-muted">1 is shaky, 5 is mastered. Tap the selected number again to clear it.</p>
                {status === 'done' ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-surface-2 px-3 py-2">
                        <span className="text-sm text-text">
                            {reviewDue
                                ? 'Spaced review due today'
                                : row?.reviewOn
                                  ? `Next review: ${formatDateKey(row.reviewOn)}`
                                  : 'Schedule spaced repetition'}
                        </span>
                        <Button
                            variant={reviewDue ? 'primary' : 'secondary'}
                            icon="event_repeat"
                            onClick={() =>
                                void markTopicReviewed(pack.id, item.topic.id, todayKey, confidence)
                                    .then(() => toast.show(`Next review scheduled for ${formatDateKey(nextReviewDate(todayKey, confidence))}.`, 'success'))
                                    .catch(fail)
                            }
                        >
                            Mark reviewed
                        </Button>
                    </div>
                ) : null}
            </section>

            <section aria-label="Learn" className="space-y-2">
                <Button icon="auto_awesome" className="w-full" onClick={() => void learnWithGemini()}>
                    Learn with Gemini
                </Button>
                {manualCopy ? (
                    <textarea
                        ref={areaRef}
                        readOnly
                        value={prompt}
                        rows={5}
                        aria-label="Gemini prompt to copy"
                        onFocus={e => e.currentTarget.select()}
                        className={cx('block w-full rounded-control border border-border bg-bg p-3 text-base text-text', FOCUS_RING)}
                    />
                ) : null}
                <Button variant="secondary" icon="description" className="w-full" onClick={studyInNotebook}>
                    Study in NotebookLM
                </Button>
                <Button variant="secondary" icon="timer" className="w-full" href={focusHref(pack.id, item.topic.id)}>
                    Log a focus session
                </Button>
                <p className="text-xs text-muted">
                    Gemini and NotebookLM open in a new tab. Only the syllabus text above is shared, and only when you paste or upload it.
                </p>
                {isCustomTopic ? (
                    <Button
                        variant="ghost"
                        icon="delete"
                        className="w-full text-danger"
                        onClick={() =>
                            void removeCustomTopicFromExam(pack.id, item.topic.id)
                                .then(() => {
                                    toast.show('Custom topic removed.', 'info');
                                    onClose();
                                })
                                .catch(fail)
                        }
                    >
                        Remove custom topic
                    </Button>
                ) : null}
            </section>
        </div>
    );
}
