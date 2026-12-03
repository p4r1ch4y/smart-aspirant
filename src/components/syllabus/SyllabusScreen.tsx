'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { StudyTopicSheet } from '@/components/handoff';
import { ExamEditorButton } from '@/components/exams/ExamEditorSheet';
import { Field, INPUT_CLASS } from '@/components/exams/ui';
import { useTracker } from '@/context/TrackerContext';
import { Button, Card, Chip, EmptyState, ProgressRing, Segmented, Sheet, cx, FOCUS_RING, Icon, useToast } from '@/design-kit/ui';
import { addCustomTopicToExam, syncRoadmapToCustomPack, useActiveTarget, useTargets, useTopicProgress } from '@/db';
import type { Target, TopicProgress } from '@/db/types';
import { dueReviewTopics } from '@/domain/exam/revision';
import type { ExamPack, Topic } from '@/domain/exam/schema';
import { flattenTopics, sharedTopicTags, syllabusProgress, type FlatTopic } from '@/domain/exam/selectors';
import { toLocalDateKey } from '@/utils/date';
import { otherExamsFor, viewPaper } from './filters';
import { stageShortName } from '@/domain/exam/selectors';
import { PaperCard } from './PaperCard';
import { useTargetPackState } from './useTargetPacks';
import { CATALOG } from '@/data/exams/catalog';

const EMPTY_PROGRESS = new Map<string, TopicProgress>();

export function SyllabusScreen() {
    const { target: activeTarget, loading } = useActiveTarget();
    const targets = useTargets();
    const { packs, missing } = useTargetPackState(targets);

    const [picked, setPicked] = useState<string | null>(null);
    const [stagePick, setStagePick] = useState<string | null>(null);
    const [query, setQuery] = useState('');
    const [sharedOnly, setSharedOnly] = useState(false);
    const [reviewOnly, setReviewOnly] = useState(false);
    const [openPapers, setOpenPapers] = useState<Record<string, boolean>>({});
    const [sheetItem, setSheetItem] = useState<FlatTopic | null>(null);
    const [addOpen, setAddOpen] = useState(false);

    const examIds = useMemo(() => (targets ?? []).map(t => t.examId), [targets]);
    const examId = picked && examIds.includes(picked) ? picked : (activeTarget?.examId ?? examIds[0] ?? null);
    const pack = examId ? (packs.get(examId) ?? null) : null;
    const progressMap = useTopicProgress(examId) ?? EMPTY_PROGRESS;

    const shared = useMemo(() => sharedTopicTags([...packs.values()]), [packs]);
    const flat = useMemo(() => (pack ? flattenTopics(pack) : []), [pack]);

    if (loading || targets === undefined) {
        return <p className="py-10 text-center text-muted">Loading your syllabus...</p>;
    }
    if (targets.length === 0 || !examId) {
        return (
            <Card>
                <EmptyState
                    icon="menu_book"
                    message="Pick the exams you are preparing for to see their syllabus."
                    action={{ label: 'Choose exams', href: '/welcome' }}
                />
            </Card>
        );
    }

    const nameOf = (id: string) => packs.get(id)?.shortName ?? CATALOG.find(e => e.id === id)?.shortName ?? id;
    const multi = targets.length > 1;

    return (
        <div className="space-y-5">
            {multi ? (
                <div role="group" aria-label="Exam" className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                    {targets.map(t => (
                        <Chip key={t.id} selected={t.examId === examId} onClick={() => setPicked(t.examId)} className="shrink-0">
                            {nameOf(t.examId)}
                        </Chip>
                    ))}
                </div>
            ) : null}

            {!pack && missing.has(examId) ? (
                <Card>
                    <EmptyState
                        icon="menu_book"
                        message="The syllabus for this exam is not available in the app yet. Check the official notification for now."
                    />
                </Card>
            ) : !pack ? (
                <p className="py-10 text-center text-muted">Loading syllabus...</p>
            ) : (
                <SyllabusBody
                    pack={pack}
                    examId={examId}
                    target={targets.find(t => t.examId === examId)}
                    multi={multi}
                    query={query}
                    setQuery={setQuery}
                    sharedOnly={sharedOnly}
                    setSharedOnly={setSharedOnly}
                    reviewOnly={reviewOnly}
                    setReviewOnly={setReviewOnly}
                    stagePick={stagePick}
                    setStagePick={setStagePick}
                    openPapers={openPapers}
                    setOpenPapers={setOpenPapers}
                    progressMap={progressMap}
                    shared={shared}
                    nameOf={nameOf}
                    flat={flat}
                    onOpen={setSheetItem}
                    onAddTopic={() => setAddOpen(true)}
                />
            )}

            {pack ? (
                <>
                    <StudyTopicSheet open={sheetItem !== null} onClose={() => setSheetItem(null)} pack={pack} item={sheetItem} />
                    <AddTopicSheet
                        open={addOpen}
                        onClose={() => setAddOpen(false)}
                        pack={pack}
                        defaultStageId={stagePick ?? pack.stages[0]?.id ?? 'exam'}
                    />
                </>
            ) : null}
        </div>
    );
}

interface BodyProps {
    pack: ExamPack;
    examId: string;
    target: Target | undefined;
    multi: boolean;
    query: string;
    setQuery: (v: string) => void;
    sharedOnly: boolean;
    setSharedOnly: (v: boolean) => void;
    reviewOnly: boolean;
    setReviewOnly: (v: boolean) => void;
    stagePick: string | null;
    setStagePick: (v: string) => void;
    openPapers: Record<string, boolean>;
    setOpenPapers: (fn: (cur: Record<string, boolean>) => Record<string, boolean>) => void;
    progressMap: ReadonlyMap<string, TopicProgress>;
    shared: Map<string, string[]>;
    nameOf: (id: string) => string;
    flat: FlatTopic[];
    onOpen: (item: FlatTopic) => void;
    onAddTopic: () => void;
}

function SyllabusBody(p: BodyProps) {
    const { pack, examId, progressMap, shared, target } = p;
    const toast = useToast();
    const { state } = useTracker();
    const todayKey = toLocalDateKey();
    const summary = syllabusProgress(pack, progressMap);
    const canImportPlanner = pack.origin !== 'curated' && summary.total === 0 && state.roadmap.length > 0;

    const doImportPlanner = async () => {
        const ok = await syncRoadmapToCustomPack(pack.id, state.roadmap);
        if (ok) toast.show(`Imported ${state.roadmap.length} weeks from Adaptive Planner.`, 'success');
        else toast.show('No new topics to import from Adaptive Planner.', 'info');
    };
    const dueCount = useMemo(() => dueReviewTopics(p.flat, progressMap, todayKey).length, [p.flat, progressMap, todayKey]);
    const filtering = p.query.trim() !== '' || p.sharedOnly || p.reviewOnly;
    const stage = pack.stages.find(s => s.id === p.stagePick) ?? pack.stages[0];

    const views = (stage?.papers ?? [])
        .map(paper =>
            viewPaper(paper, {
                query: p.query,
                sharedOnly: p.sharedOnly,
                shared,
                examId,
                reviewOnly: p.reviewOnly,
                progress: progressMap,
                todayKey,
            }),
        )
        // While filtering, hide papers with no match.
        .filter(v => !filtering || v.topicIds.length > 0);

    const sharedNames = (topic: Topic) =>
        p.sharedOnly ? otherExamsFor(topic, shared, examId).map(p.nameOf) : [];

    const openTopic = (subjectId: string, topic: Topic) => {
        const hit = p.flat.find(f => f.stageId === stage?.id && f.subjectId === subjectId && f.topic.id === topic.id);
        const any = hit ?? p.flat.find(f => f.topic.id === topic.id);
        if (any) p.onOpen(any);
    };

    return (
        <>
            <Card className="flex flex-wrap items-center gap-4">
                <ProgressRing value={summary.percent} label={`${pack.shortName} syllabus covered`} size={88}>
                    {summary.percent}%
                </ProgressRing>
                <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-bold leading-7">{pack.shortName}</h2>
                    <p className="text-sm text-muted">{pack.name}</p>
                    <p className="mt-1 text-sm">
                        {summary.total === 0
                            ? 'No topics listed yet. Add your own topics to track progress here.'
                            : `${summary.done} of ${summary.total} topics done, ${summary.inProgress} in progress${dueCount > 0 ? `, ${dueCount} due for review` : ''}`}
                    </p>
                </div>
                <div className="flex w-full flex-wrap items-center gap-2">
                    <label className="relative block min-w-0 flex-1 basis-56">
                        <span className="sr-only">Search topics</span>
                        <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl text-muted" />
                        <input
                            type="search"
                            value={p.query}
                            onChange={e => p.setQuery(e.target.value)}
                            placeholder="Search topics"
                            className={cx(
                                'block min-h-11 w-full rounded-control border border-border bg-bg pl-10 pr-3 text-base text-text',
                                FOCUS_RING,
                            )}
                        />
                    </label>
                    {dueCount > 0 || p.reviewOnly ? (
                        <Chip icon="event_repeat" selected={p.reviewOnly} onClick={() => p.setReviewOnly(!p.reviewOnly)}>
                            {`Due for review (${dueCount})`}
                        </Chip>
                    ) : null}
                    {p.multi ? (
                        <Chip icon="join_inner" selected={p.sharedOnly} onClick={() => p.setSharedOnly(!p.sharedOnly)}>
                            Shared with my other exams
                        </Chip>
                    ) : null}
                    <Button variant="secondary" icon="add" onClick={p.onAddTopic}>
                        Add topic
                    </Button>
                    {target && pack.origin !== 'curated' ? (
                        <>
                            <ExamEditorButton key={`${examId}-edit`} pack={pack} target={target} mode="manual">Edit syllabus</ExamEditorButton>
                            <ExamEditorButton key={`${examId}-research`} pack={pack} target={target} mode="research" primary={summary.total === 0}>
                                {summary.total === 0 ? 'Fetch syllabus with AI' : 'Refresh with AI'}
                            </ExamEditorButton>
                        </>
                    ) : null}
                    {canImportPlanner ? (
                        <Button variant="secondary" icon="sync" onClick={() => void doImportPlanner()}>
                            Import from Adaptive Planner
                        </Button>
                    ) : null}
                    <Button href={`/roadmap?exam=${encodeURIComponent(examId)}`} variant="secondary" icon="map">
                        Roadmap view
                    </Button>
                </div>
            </Card>

            {pack.stages.length > 1 ? (
                <div className="overflow-x-auto">
                    <Segmented
                        aria-label="Stage"
                        value={stage?.id ?? ''}
                        onChange={p.setStagePick}
                        options={pack.stages.map(s => ({ value: s.id, label: stageShortName(s) }))}
                        className="min-w-full"
                    />
                </div>
            ) : null}

            {views.length === 0 ? (
                <Card>
                    <EmptyState
                        icon="search_off"
                        message={filtering ? 'No topics match in this stage.' : 'This stage has no papers listed yet.'}
                    />
                </Card>
            ) : (
                <div className="space-y-4">
                    {views.map((v, i) => (
                        <PaperCard
                            key={v.paper.id}
                            view={v}
                            examId={examId}
                            progress={progressMap}
                            open={filtering || (p.openPapers[`${examId}/${stage?.id}/${v.paper.id}`] ?? i === 0)}
                            onToggle={() =>
                                p.setOpenPapers(cur => {
                                    const k = `${examId}/${stage?.id}/${v.paper.id}`;
                                    return { ...cur, [k]: !(cur[k] ?? i === 0) };
                                })
                            }
                            sharedNames={sharedNames}
                            onOpenTopic={openTopic}
                        />
                    ))}
                </div>
            )}
        </>
    );
}

function AddTopicSheet({
    open,
    onClose,
    pack,
    defaultStageId,
}: {
    open: boolean;
    onClose: () => void;
    pack: ExamPack;
    defaultStageId: string;
}) {
    const toast = useToast();
    const stageOptions = pack.stages;
    const [stageId, setStageId] = useState(defaultStageId);
    const stage = stageOptions.find(s => s.id === stageId) ?? stageOptions[0];
    const paperOptions = stage?.papers ?? [];
    const [paperId, setPaperId] = useState(paperOptions[0]?.id ?? 'custom-paper');
    const [subjectName, setSubjectName] = useState('');
    const [topicName, setTopicName] = useState('');
    const [subtopicsText, setSubtopicsText] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const activePaperId = paperOptions.some(p => p.id === paperId) ? paperId : (paperOptions[0]?.id ?? 'custom-paper');

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (!subjectName.trim() || !topicName.trim()) {
            setError('Enter both a subject and a topic name.');
            return;
        }
        setBusy(true);
        setError(null);
        try {
            await addCustomTopicToExam({
                examId: pack.id,
                stageId: stage?.id ?? 'exam',
                paperId: activePaperId,
                subjectName: subjectName.trim(),
                topicName: topicName.trim(),
                subtopics: subtopicsText.split(',').map(s => s.trim()).filter(Boolean),
            });
            toast.show(`Added "${topicName.trim()}" to ${pack.shortName}.`, 'success');
            setTopicName('');
            setSubtopicsText('');
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not add topic.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <Sheet open={open} onClose={onClose} title={`Add topic to ${pack.shortName}`}>
            <form onSubmit={submit} className="space-y-4" noValidate>
                {stageOptions.length > 1 ? (
                    <Field label="Stage" htmlFor="add-topic-stage">
                        <select
                            id="add-topic-stage"
                            className={INPUT_CLASS}
                            value={stage?.id ?? ''}
                            onChange={e => setStageId(e.target.value)}
                        >
                            {stageOptions.map(s => (
                                <option key={s.id} value={s.id}>{s.name}</option>
                            ))}
                        </select>
                    </Field>
                ) : null}
                {paperOptions.length > 1 ? (
                    <Field label="Paper" htmlFor="add-topic-paper">
                        <select
                            id="add-topic-paper"
                            className={INPUT_CLASS}
                            value={activePaperId}
                            onChange={e => setPaperId(e.target.value)}
                        >
                            {paperOptions.map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                    </Field>
                ) : null}
                <Field label="Subject" htmlFor="add-topic-subject" hint="For example: Optional Paper 1 or State GK">
                    <input
                        id="add-topic-subject"
                        className={INPUT_CLASS}
                        value={subjectName}
                        maxLength={80}
                        onChange={e => setSubjectName(e.target.value)}
                    />
                </Field>
                <Field label="Topic name" htmlFor="add-topic-name" error={error}>
                    <input
                        id="add-topic-name"
                        className={INPUT_CLASS}
                        value={topicName}
                        maxLength={120}
                        onChange={e => setTopicName(e.target.value)}
                    />
                </Field>
                <Field label="Subtopics (optional, comma-separated)" htmlFor="add-topic-subtopics">
                    <input
                        id="add-topic-subtopics"
                        className={INPUT_CLASS}
                        value={subtopicsText}
                        maxLength={240}
                        onChange={e => setSubtopicsText(e.target.value)}
                    />
                </Field>
                <div className="flex flex-wrap justify-end gap-2">
                    <Button variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button type="submit" loading={busy}>Add topic</Button>
                </div>
            </form>
        </Sheet>
    );
}
