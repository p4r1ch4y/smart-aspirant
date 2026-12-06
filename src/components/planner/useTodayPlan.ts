'use client';
import { useMemo } from 'react';
import {
    useActiveTarget, usePlannerDay, usePlannerTasks, useSessions, useSetting, useTopicProgress,
} from '@/db';
import type { ExamPack } from '@/domain/exam/schema';
import { daysBetweenKeys, toLocalDateKey } from '@/utils/date';
import { flattenTopics, nextExamDate, type FlatTopic } from '@/domain/exam/selectors';
import { buildToday, DEFAULT_DAILY_MINUTES, type TodayResult } from '@/domain/planner/today';
import { hoursPerDayFromWeekly } from '@/domain/planner/profileBridge';
import type { PlannerDay, PlannerTask, TopicProgress } from '@/db/types';

export const DAILY_MINUTES_SETTING = 'planner.dailyMinutes';

export interface TodayPlan extends TodayResult {
    todayKey: string;
    pack: ExamPack | null;
    flat: FlatTopic[];
    progress: ReadonlyMap<string, TopicProgress>;
    tasks: PlannerTask[];
    day: PlannerDay | null;
    dailyMinutes: number;
    energy: 'low' | 'normal';
    examDateKey: string | null;
    /** Cards finished today: derived cards marked done plus stored tasks completed today. */
    doneToday: number;
}

/**
 * Today's list from Dexie, shared by the Planner, Home and Roadmap so all three agree.
 * Undefined while any local source is still loading.
 */
export function useTodayPlan(todayKey: string): TodayPlan | undefined {
    const { target, pack, loading } = useActiveTarget();
    const progress = useTopicProgress(pack?.id);
    const tasks = usePlannerTasks();
    const day = usePlannerDay(todayKey);
    const sessions = useSessions('0000-00-00', todayKey);
    const stored = useSetting<number | null>(DAILY_MINUTES_SETTING, null);
    return useMemo(() => {
        if (loading || !progress || !tasks || day === undefined || !sessions || stored === undefined) return undefined;
        const flat = pack ? flattenTopics(pack) : [];
        const dailyMinutes = typeof stored === 'number' && stored > 0
            ? stored
            : target?.weeklyHours ? Math.round(hoursPerDayFromWeekly(target.weeklyHours) * 60) : DEFAULT_DAILY_MINUTES;
        const lastActive = sessions.reduce<string | null>((m, s) => (s.dateKey <= todayKey && (!m || s.dateKey > m) ? s.dateKey : m), null);
        const daysSinceLastActive = lastActive ? daysBetweenKeys(lastActive, todayKey) : null;
        const energy = day?.energy ?? 'normal';
        const result = buildToday({
            todayKey, examId: pack?.id ?? null, flat, progress, tasks, day, dailyMinutes, daysSinceLastActive, energy,
        });
        const doneToday = (day?.doneKeys.length ?? 0)
            + tasks.filter(t => t.status === 'done' && t.doneAt !== null && toLocalDateKey(new Date(t.doneAt)) === todayKey).length;
        return {
            ...result, todayKey, pack, flat, progress, tasks, day, dailyMinutes, energy,
            examDateKey: (target ? nextExamDate(target, pack, todayKey)?.date : null) ?? null,
            doneToday,
        };
    }, [loading, progress, tasks, day, sessions, stored, pack, target, todayKey]);
}
