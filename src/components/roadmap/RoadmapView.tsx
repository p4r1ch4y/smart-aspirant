'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import { useSearchParams } from 'next/navigation';
import { ReactFlowProvider } from '@xyflow/react';
import { useTargetPacks } from '@/components/syllabus/useTargetPacks';
import { ExamEditorButton } from '@/components/exams/ExamEditorSheet';
import { useTracker } from '@/context/TrackerContext';
import { Button, Card, Chip, EmptyState, Segmented, useToast } from '@/design-kit/ui';
import { syncRoadmapToCustomPack, useActiveTarget, useExamPack, useTargets, useTopicProgress } from '@/db';
import type { TopicProgress } from '@/db/types';
import { flattenTopics } from '@/domain/exam/selectors';
import { buildTimeline } from '@/domain/exam/timeline';
import { toLocalDateKey } from '@/utils/date';
import { RoadmapCanvas } from './RoadmapCanvas';
import { TimelineView } from './TimelineView';

type RoadmapViewMode = 'map' | 'timeline';

const EMPTY_PROGRESS = new Map<string, TopicProgress>();
const PHONE_QUERY = '(max-width: 639px)';

const VIEW_OPTIONS = [
    { value: 'map', label: 'Map', icon: 'account_tree' },
    { value: 'timeline', label: 'Timeline', icon: 'timeline' },
] as const;

function subscribePhone(onChange: () => void) {
    const query = window.matchMedia(PHONE_QUERY);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
}

/** True below 640 px. False on the server so the first paint matches. */
function usePhone(): boolean {
    return useSyncExternalStore(subscribePhone, () => window.matchMedia(PHONE_QUERY).matches, () => false);
}

function isViewMode(v: string | null): v is RoadmapViewMode {
    return v === 'map' || v === 'timeline';
}

/**
 * Roadmap of the selected exam, built from its pack: a Map (React Flow canvas) and a Timeline (dates).
 * The exam and view live in the URL (?exam=<examId>&view=map|timeline) so links can be shared and reloads keep them.
 */
export default function RoadmapView() {
    const params = useSearchParams();
    const toast = useToast();
    const { state } = useTracker();
    const { target: activeTarget, loading } = useActiveTarget();
    const targets = useTargets();
    const packs = useTargetPacks(targets);
    const phone = usePhone();
    const [todayKey] = useState(() => toLocalDateKey());

    const examIds = useMemo(() => (targets ?? []).map(t => t.examId), [targets]);
    const examParam = params.get('exam');
    const examId = examParam && examIds.includes(examParam) ? examParam : (activeTarget?.examId ?? examIds[0] ?? null);
    const target = (targets ?? []).find(t => t.examId === examId) ?? null;
    const pack = useExamPack(examId);
    const progress = useTopicProgress(examId) ?? EMPTY_PROGRESS;

    const viewParam = params.get('view');
    const view: RoadmapViewMode = isViewMode(viewParam) ? viewParam : phone ? 'timeline' : 'map';

    const timeline = useMemo(
        () => (pack && target ? buildTimeline(pack, target, progress, todayKey) : null),
        [pack, target, progress, todayKey],
    );

    // The router would refetch the route for a query-only change; history.replaceState updates useSearchParams at once.
    const setParam = (key: 'exam' | 'view', value: string) => {
        const next = new URLSearchParams(params.toString());
        next.set(key, value);
        window.history.replaceState(null, '', `${window.location.pathname}?${next.toString()}`);
    };

    if (loading || targets === undefined) {
        return <p className="py-10 text-center text-muted">Loading your roadmap...</p>;
    }
    if (targets.length === 0 || !examId) {
        return (
            <Card>
                <EmptyState
                    icon="account_tree"
                    message="Pick the exams you are preparing for to see their roadmap."
                    action={{ label: 'Choose my exams', href: '/welcome' }}
                />
            </Card>
        );
    }

    const multi = targets.length > 1;
    const isEmptyCustom = pack && pack.origin !== 'curated' && flattenTopics(pack).length === 0;

    const doImportPlanner = async () => {
        if (!pack) return;
        const ok = await syncRoadmapToCustomPack(pack.id, state.roadmap);
        if (ok) toast.show(`Imported ${state.roadmap.length} weeks from Adaptive Planner.`, 'success');
        else toast.show('No new topics to import from Adaptive Planner.', 'info');
    };

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                {multi ? (
                    <div
                        role="group"
                        aria-label="Exam"
                        className="-mx-4 flex min-w-0 basis-full gap-2 overflow-x-auto px-4 sm:mx-0 sm:basis-0 sm:flex-1 sm:px-0"
                    >
                        {targets.map(t => (
                            <Chip
                                key={t.id}
                                selected={t.examId === examId}
                                onClick={() => setParam('exam', t.examId)}
                                className="shrink-0"
                            >
                                {packs.get(t.examId)?.shortName ?? t.examId}
                            </Chip>
                        ))}
                    </div>
                ) : null}
                <div className="sm:ml-auto">
                    <Segmented<RoadmapViewMode>
                        aria-label="Roadmap view"
                        value={view}
                        options={VIEW_OPTIONS}
                        onChange={v => setParam('view', v)}
                    />
                </div>
            </div>

            {isEmptyCustom && target ? (
                <Card className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-muted">
                        This custom exam has no syllabus topics yet. Add your own or review an AI draft:
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <ExamEditorButton key={`${pack.id}-edit`} pack={pack} target={target} mode="manual">Edit syllabus</ExamEditorButton>
                        <ExamEditorButton key={`${pack.id}-research`} pack={pack} target={target} mode="research" primary>Fetch syllabus with AI</ExamEditorButton>
                        {state.roadmap.length > 0 ? (
                            <Button variant="secondary" icon="sync" onClick={() => void doImportPlanner()}>
                                Import from Adaptive Planner
                            </Button>
                        ) : null}
                    </div>
                </Card>
            ) : null}

            {pack === undefined ? (
                <p className="py-10 text-center text-muted">Loading the syllabus...</p>
            ) : pack === null || !timeline ? (
                <Card>
                    <EmptyState
                        icon="menu_book"
                        message="We do not have a syllabus for this exam yet."
                        action={{ label: 'Manage my exams', href: '/exams' }}
                    />
                </Card>
            ) : view === 'map' ? (
                <ReactFlowProvider key={pack.id}>
                    <RoadmapCanvas pack={pack} examId={pack.id} progress={progress} timeline={timeline} />
                </ReactFlowProvider>
            ) : (
                <TimelineView timeline={timeline} examName={pack.name} />
            )}
        </div>
    );
}
