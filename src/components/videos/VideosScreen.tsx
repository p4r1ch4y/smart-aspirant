'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import VideoLearningView from '@/components/resources/VideoLearningView';
import { Segmented, type SegmentedOption } from '@/design-kit/ui';
import { RecommendedTalks } from './RecommendedTalks';

type Tab = 'recommended' | 'library';

const TABS: readonly SegmentedOption<Tab>[] = [
    { value: 'recommended', label: 'Recommended', icon: 'auto_awesome' },
    { value: 'library', label: 'My courses', icon: 'video_library' },
];

const BASE_PATH = '/videos';

/** Videos page. The tab lives in the URL (?tab=library) so other screens can link straight to the course library. */
export function VideosScreen() {
    const router = useRouter();
    const params = useSearchParams();
    const tab: Tab = params.get('tab') === 'library' ? 'library' : 'recommended';

    const setTab = (next: Tab) => {
        router.replace(next === 'library' ? `${BASE_PATH}?tab=library` : BASE_PATH, { scroll: false });
    };

    return (
        <div className="mx-auto max-w-7xl space-y-6">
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
            {tab === 'library' ? <VideoLearningView /> : <RecommendedTalks />}
        </div>
    );
}
