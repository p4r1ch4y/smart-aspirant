import { Suspense } from 'react';
import RoadmapView from '@/components/roadmap/RoadmapView';
import { KEYBOARD_HELP_ID } from '@/components/roadmap/constants';
import { RoadmapNextUp } from '@/components/roadmap/RoadmapNextUp';

export default function RoadmapPage() {
    return (
        <>
            <h1 className="sr-only">Syllabus roadmap</h1>
            <p id={KEYBOARD_HELP_ID} className="sr-only">
                Map view: focus the map, then use the arrow keys to move around, plus and minus to zoom, and 0 to fit the whole
                roadmap. Press Enter on a box to open its status panel, and Escape to close it. The timeline view lists the
                same exam stages in date order.
            </p>
            <RoadmapNextUp />
            <Suspense fallback={<p className="py-10 text-center text-muted">Loading your roadmap...</p>}>
                <RoadmapView />
            </Suspense>
        </>
    );
}
