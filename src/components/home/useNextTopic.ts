'use client';
import { useMemo } from 'react';
import type { RoadmapSuggestion } from '@/a2ui/surfaces/featureActions';
import { useTodayPlan, type TodayPlan } from '@/components/planner/useTodayPlan';

/**
 * Next topic of the active exam from the same builder the Planner's Today list uses: the first
 * review or new topic that is not locked. Null when there is none, undefined while loading.
 * Used by Home and Roadmap so both suggest the same topic as the Planner.
 */
export function useNextTopic(todayKey: string): RoadmapSuggestion | null | undefined {
    const plan = useTodayPlan(todayKey);
    return useMemo(() => (plan ? nextTopicOf(plan) : undefined), [plan]);
}

/** First review or new-topic card of a plan as a suggestion; null when the plan has none. */
export function nextTopicOf(plan: Pick<TodayPlan, 'cards' | 'pack'>): RoadmapSuggestion | null {
    const card = plan.cards.find(c => c.kind !== 'task' && !c.locked && c.examId && c.topicId) ?? null;
    if (!card || !plan.pack || !card.examId || !card.topicId) return null;
    return {
        kind: card.kind === 'review' ? 'review' : 'continue',
        examId: card.examId,
        topicId: card.topicId,
        topicName: card.title,
        subjectName: card.subject,
        examShortName: plan.pack.shortName,
    };
}
