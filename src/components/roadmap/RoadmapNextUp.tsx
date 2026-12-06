'use client';

import { useMemo } from 'react';
import { roadmapAction } from '@/a2ui/surfaces/featureActions';
import { useNextTopic } from '@/components/home/useNextTopic';
import { PageAction } from '@/components/pageAction/PageAction';
import { toLocalDateKey } from '@/utils/date';

/** "Next on your map" above the roadmap: the same topic Home suggests, one tap to focus on it. */
export function RoadmapNextUp() {
    const next = useNextTopic(toLocalDateKey());
    const action = useMemo(() => (next === undefined ? null : roadmapAction(next)), [next]);
    return (
        <div className="mb-4">
            <PageAction surfaceId="roadmap-action" action={action} />
        </div>
    );
}
