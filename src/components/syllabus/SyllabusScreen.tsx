'use client';

import { useMemo, useState } from 'react';
import { StudyTopicSheet } from '@/components/handoff';
import { Button, Card, Chip, EmptyState, ProgressRing, Segmented, cx, FOCUS_RING, Icon } from '@/design-kit/ui';
import { useActiveTarget, useExamPack, useTargets, useTopicProgress } from '@/db';
import type { TopicProgress } from '@/db/types';
import type { ExamPack, Topic } from '@/domain/exam/schema';
import { flattenTopics, sharedTopicTags, syllabusProgress, type FlatTopic } from '@/domain/exam/selectors';
import { otherExamsFor, viewPaper } from './filters';
import { stageShortName } from '@/domain/exam/selectors';
import { PaperCard } from './PaperCard';
import { useTargetPacks } from './useTargetPacks';

const EMPTY_PROGRESS = new Map<string, TopicProgress>();

export function SyllabusScreen() {
    const { target: activeTarget, loading } = useActiveTarget();
    const targets = useTargets();
    const packs = useTargetPacks(targets);

    const [picked, setPicked] = useState<string | null>(null);
    const [stagePick, setStagePick] = useState<string | null>(null);
    const [query, setQuery] = useState('');
    const [sharedOnly, setSharedOnly] = useState(false);
    const [openPapers, setOpenPapers] = useState<Record<string, boolean>>({});
    const [sheetItem, setSheetItem] = useState<FlatTopic | null>(null);

    const examIds = useMemo(() => (targets ?? []).map(t => t.examId), [targets]);
    const examId = picked && examIds.includes(picked) ? picked : (activeTarget?.examId ?? examIds[0] ?? null);
    const pack = examId ? (packs.get(examId) ?? null) : null;
    // null once loaded and no pack file exists for this exam; undefined while loading.
    const packLookup = useExamPack(examId);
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

    const nameOf = (id: string) => packs.get(id)?.shortName ?? id;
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

            {!pack ? (
                packLookup === null ? (
                    <Card>
                        <EmptyState icon="menu_book" message="We do not have a syllabus for this exam yet." />
                    </Card>
                ) : (
                    <p className="py-10 text-center text-muted">Loading syllabus...</p>
                )
            ) : (
                <SyllabusBody
                    pack={pack}
                    examId={examId}
                    multi={multi}
                    query={query}
                    setQuery={setQuery}
                    sharedOnly={sharedOnly}
                    setSharedOnly={setSharedOnly}
                    stagePick={stagePick}
                    setStagePick={setStagePick}
                    openPapers={openPapers}
                    setOpenPapers={setOpenPapers}
                    progressMap={progressMap}
                    shared={shared}
                    nameOf={nameOf}
                    flat={flat}
                    onOpen={setSheetItem}
                />
            )}

            {pack ? (
                <StudyTopicSheet open={sheetItem !== null} onClose={() => setSheetItem(null)} pack={pack} item={sheetItem} />
            ) : null}
        </div>
    );
}

interface BodyProps {
    pack: ExamPack;
    examId: string;
    multi: boolean;
    query: string;
    setQuery: (v: string) => void;
    sharedOnly: boolean;
    setSharedOnly: (v: boolean) => void;
    stagePick: string | null;
    setStagePick: (v: string) => void;
    openPapers: Record<string, boolean>;
    setOpenPapers: (fn: (cur: Record<string, boolean>) => Record<string, boolean>) => void;
    progressMap: ReadonlyMap<string, TopicProgress>;
    shared: Map<string, string[]>;
    nameOf: (id: string) => string;
    flat: FlatTopic[];
    onOpen: (item: FlatTopic) => void;
}

function SyllabusBody(p: BodyProps) {
    const { pack, examId, progressMap, shared } = p;
    const summary = syllabusProgress(pack, progressMap);
    const filtering = p.query.trim() !== '' || p.sharedOnly;
    const stage = pack.stages.find(s => s.id === p.stagePick) ?? pack.stages[0];

    const views = (stage?.papers ?? [])
        .map(paper => viewPaper(paper, { query: p.query, sharedOnly: p.sharedOnly, shared, examId }))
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
                            ? 'The official notice lists sections only, so there are no topics to track yet.'
                            : `${summary.done} of ${summary.total} topics done, ${summary.inProgress} in progress`}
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
                    {p.multi ? (
                        <Chip icon="join_inner" selected={p.sharedOnly} onClick={() => p.setSharedOnly(!p.sharedOnly)}>
                            Shared with my other exams
                        </Chip>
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
                            open={filtering || (p.openPapers[`${stage?.id}/${v.paper.id}`] ?? i === 0)}
                            onToggle={() =>
                                p.setOpenPapers(cur => {
                                    const k = `${stage?.id}/${v.paper.id}`;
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
