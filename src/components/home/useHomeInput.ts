'use client';

import { useMemo } from 'react';
import { useTracker } from '@/context/TrackerContext';
import { getResources, popularForFamily, resolvePinned } from '@/data/resources';
import { useActiveTarget, useExamPack, useSessions, useSetting, useTargets } from '@/db/hooks';
import { useNextTopic } from './useNextTopic';
import { nextExamDate } from '@/domain/exam/selectors';
import { usePinnedResources } from '@/components/quicklinks/usePinnedResources';
import { daysLeft, firstName, planDayKey, unifiedStreak, unifiedTodayMinutes } from '@/components/today/helpers';
import type { HomeInput } from '@/a2ui/surfaces/home';
import { TaskStatus } from '@/types/tracker';
import { toLocalDateKey } from '@/utils/date';

const POPULAR_COUNT = 4;

/** Everything the Home surface shows, from Dexie and the planner context. Same sources as the old Today screen. */
export function useHomeInput(now: Date): { input: HomeInput; name: string; settled: boolean } {
    const todayKey = toLocalDateKey(now);
    const { state, isInitialized } = useTracker();
    const targets = useTargets();
    const { pack } = useActiveTarget();
    const nextTopic = useNextTopic(todayKey);
    const profileName = useSetting<string>('profile.name', '');
    const sessions = useSessions(todayKey, todayKey);
    const allSessions = useSessions('0000-00-00', todayKey);
    const { pinned: pinnedIds } = usePinnedResources();

    const sortedTargets = useMemo(() => [...(targets ?? [])].sort((a, b) => a.priority - b.priority), [targets]);
    const firstTarget = sortedTargets[0] ?? null;
    const firstPack = useExamPack(firstTarget?.examId);

    const input = useMemo<HomeInput>(() => {
        const plan = state.currentDayPlan;
        const allPlans = [...state.history, plan];
        const todays = isInitialized && plan && planDayKey(plan) === todayKey ? plan.tasks : [];
        const pending = todays.find((t) => t.status === TaskStatus.PENDING) ?? null;

        const suggestion: HomeInput['suggestion'] = nextTopic ?? null;

        let countdown: HomeInput['countdown'] = null;
        if (firstTarget && firstPack !== undefined) {
            const next = nextExamDate(firstTarget, firstPack, todayKey);
            const left = next ? daysLeft(next.date, todayKey) : null;
            if (next && left !== null && left >= 0) {
                countdown = {
                    examShortName: firstPack?.shortName ?? firstTarget.examId,
                    stageShortName: next.stageShortName || '',
                    days: left,
                };
            }
        }

        const all = getResources();
        const pinned = resolvePinned(all, pinnedIds).filter((r) => r.category !== 'ai-tools').slice(0, 6);
        const popular = pinned.length ? [] : popularForFamily(all, pack?.family ?? null, POPULAR_COUNT);

        return {
            loading: !isInitialized || targets === undefined,
            hasTargets: (targets?.length ?? 0) > 0,
            task: pending ? { id: pending.id, title: pending.title, subject: pending.subject, durationMinutes: pending.durationMinutes } : null,
            suggestion,
            todayMinutes: sessions && isInitialized ? unifiedTodayMinutes(todayKey, sessions, allPlans) : undefined,
            streak: allSessions && isInitialized ? unifiedStreak(todayKey, allSessions, allPlans) : undefined,
            countdown,
            plan: todays.length ? { done: todays.filter((t) => t.status === TaskStatus.COMPLETED).length, total: todays.length } : null,
            pinned,
            popular,
            pinnedIds,
        };
    }, [state, isInitialized, todayKey, pack, nextTopic, firstTarget, firstPack, targets, sessions, allSessions, pinnedIds]);

    // Every local source has answered (IndexedDB reads resolve one by one). Building the surface
    // only then avoids rebuilding it several times, which cost render time and layout shift.
    const settled =
        isInitialized && targets !== undefined && sessions !== undefined && allSessions !== undefined &&
        profileName !== undefined && nextTopic !== undefined && (firstTarget === null || firstPack !== undefined);
    return { input, name: firstName(profileName, state.userProfile?.name), settled };
}
