'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import type { A2uiAction } from '@/a2ui';
import { PLAY_TALK_ACTION, videosAction } from '@/a2ui/surfaces/featureActions';
import VideoLearningView from '@/components/resources/VideoLearningView';
import { PageAction } from '@/components/pageAction/PageAction';
import { Skeleton } from '@/components/today/Skeleton';
import { useTracker } from '@/context/TrackerContext';
import { RECOMMENDED_TALKS, WATCHED_SETTING_KEY, nextUnwatched, sanitizeWatched } from '@/data/videos/recommendedTalks';
import { useSetting } from '@/db';
import { Segmented, type SegmentedOption } from '@/design-kit/ui';
import { RecommendedTalks } from './RecommendedTalks';

type Tab = 'recommended' | 'library';

const TABS: readonly SegmentedOption<Tab>[] = [
    { value: 'recommended', label: 'Recommended', icon: 'auto_awesome' },
    { value: 'library', label: 'My courses', icon: 'video_library' },
];

const BASE_PATH = '/videos';
const NO_IDS: readonly string[] = [];

/**
 * Videos page. The tab lives in the URL (?tab=library) so other screens can link straight to the
 * course library; ?course= opens a course, ?add=1 opens the import sheet, ?play= starts a talk.
 * The main action (resume a course, or watch the next talk) is the docked card on phones.
 */
export function VideosScreen() {
    const router = useRouter();
    const params = useSearchParams();
    const tab: Tab = params.get('tab') === 'library' ? 'library' : 'recommended';
    const courseParam = params.get('course');
    const addParam = params.get('add') === '1';
    const playParam = params.get('play');
    const { state, isInitialized } = useTracker();
    const rawWatched = useSetting<unknown>(WATCHED_SETTING_KEY, NO_IDS);

    const action = useMemo(() => {
        if (!isInitialized || rawWatched === undefined) return null;
        const next = nextUnwatched(sanitizeWatched(rawWatched ?? NO_IDS));
        const talk = next ? { id: next.id, title: next.title, speaker: next.speaker, minutes: Math.round(next.lengthSeconds / 60) } : null;
        return videosAction(state.videoCourses ?? [], talk);
    }, [isInitialized, rawWatched, state.videoCourses]);

    const onPageAction = useCallback(
        (a: A2uiAction) => {
            if (a.name !== PLAY_TALK_ACTION) return false;
            const id = typeof a.context.id === 'string' && RECOMMENDED_TALKS.some((t) => t.id === a.context.id) ? a.context.id : null;
            if (id) router.replace(`${BASE_PATH}?play=${encodeURIComponent(id)}`, { scroll: false });
            return true;
        },
        [router],
    );

    const setTab = (next: Tab) => {
        router.replace(next === 'library' ? `${BASE_PATH}?tab=library` : BASE_PATH, { scroll: false });
    };

    return (
        <div className="mx-auto max-w-7xl space-y-6 pb-24 sm:pb-0">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-text">Videos</h1>
                    <p className="mt-1 text-muted">
                        {tab === 'library'
                            ? 'Your own courses and playlists, with progress and notes.'
                            : 'Hand-picked talks for the skills that last beyond the exam.'}
                    </p>
                </div>
                <Segmented aria-label="Video section" options={TABS} value={tab} onChange={setTab} />
            </header>
            <PageAction surfaceId="videos-action" action={action} onPageAction={onPageAction} />
            {tab === 'library' ? (
                isInitialized ? (
                    <VideoLearningView key={`${courseParam ?? ''}|${addParam}`} initialCourseId={courseParam} openAdd={addParam} />
                ) : (
                    <Skeleton className="h-64" />
                )
            ) : (
                <RecommendedTalks key={playParam ?? ''} playId={playParam} />
            )}
        </div>
    );
}
