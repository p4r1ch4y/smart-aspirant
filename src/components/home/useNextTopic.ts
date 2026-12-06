'use client';

import { useMemo } from 'react';
import type { RoadmapSuggestion } from '@/a2ui/surfaces/featureActions';
import { useActiveTarget, useTopicProgress } from '@/db/hooks';
import { nextSyllabusSuggestion } from '@/domain/exam/revision';
import { flattenTopics } from '@/domain/exam/selectors';

/**
 * Next topic of the active exam: a due spaced review first, else one in progress. Null when there
 * is none, undefined while loading. Used by Home and Roadmap so both suggest the same topic.
 */
export function useNextTopic(todayKey: string): RoadmapSuggestion | null | undefined {
    const { pack, loading } = useActiveTarget();
    const topicProgress = useTopicProgress(pack?.id);
    return useMemo(() => {
        if (loading) return undefined;
        if (!pack) return null;
        if (!topicProgress) return undefined;
        const hit = nextSyllabusSuggestion(flattenTopics(pack), topicProgress, todayKey);
        if (!hit) return null;
        return {
            kind: hit.kind,
            examId: pack.id,
            topicId: hit.flat.topic.id,
            topicName: hit.flat.topic.name,
            subjectName: hit.flat.subjectName,
            examShortName: pack.shortName,
        };
    }, [loading, pack, topicProgress, todayKey]);
}
