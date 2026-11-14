'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import type { ExamPack } from '@/domain/exam/schema';
import { toLocalDateKey } from '@/utils/date';
import { hasIndexedDb } from './db';
import {
    getActiveTargetId, getPack, getSetting, listSessions, listTargets, listTopicProgress,
} from './repo';
import type { StudySession, Target, TopicProgress } from './types';

/** Runs a live query; yields undefined during SSR, before first result, or on storage errors. */
function useLive<T>(fn: () => Promise<T>, deps: unknown[]): T | undefined {
    return useLiveQuery(
        () => (hasIndexedDb() ? fn().catch(() => undefined) : Promise.resolve(undefined)),
        deps,
    );
}

export function useTargets(): Target[] | undefined {
    return useLive(listTargets, []);
}

export function useExamPack(examId: string | null | undefined): ExamPack | null | undefined {
    return useLive(async () => (examId ? getPack(examId) : null), [examId]);
}

export function useActiveTarget(): { target: Target | null; pack: ExamPack | null; loading: boolean } {
    const result = useLive(async () => {
        const [targets, activeId] = await Promise.all([listTargets(), getActiveTargetId()]);
        const target = targets.find(t => t.id === activeId) ?? null;
        const pack = target ? await getPack(target.examId) : null;
        return { target, pack };
    }, []);
    return { target: result?.target ?? null, pack: result?.pack ?? null, loading: result === undefined };
}

export function useTopicProgress(examId: string | null | undefined): Map<string, TopicProgress> | undefined {
    const rows = useLive(async () => (examId ? listTopicProgress(examId) : []), [examId]);
    return useMemo(() => (rows ? new Map(rows.map(r => [r.topicId, r])) : undefined), [rows]);
}

export function useSessions(fromKey: string, toKey: string): StudySession[] | undefined {
    return useLive(() => listSessions({ fromKey, toKey }), [fromKey, toKey]);
}

export function useTodayMinutes(): number | undefined {
    const key = toLocalDateKey();
    const rows = useSessions(key, key);
    return rows?.reduce((sum, s) => sum + s.minutes, 0);
}

function shiftKey(key: string, days: number): string {
    const [y, m, d] = key.split('-').map(Number);
    return toLocalDateKey(new Date(y, m - 1, d + days));
}

/** Pure streak math over a set of day keys that have study time. */
export function computeStreak(activeDays: ReadonlySet<string>, todayKey: string): number {
    let cursor = activeDays.has(todayKey) ? todayKey : shiftKey(todayKey, -1);
    let streak = 0;
    while (activeDays.has(cursor)) {
        streak++;
        cursor = shiftKey(cursor, -1);
    }
    return streak;
}

export function useStreak(): number | undefined {
    const todayKey = toLocalDateKey();
    const days = useLive(async () => {
        const rows = await listSessions({ fromKey: '0000-00-00', toKey: todayKey });
        return new Set(rows.filter(s => s.minutes >= 1).map(s => s.dateKey));
    }, [todayKey]);
    return days ? computeStreak(days, todayKey) : undefined;
}

export function useSetting<T>(key: string, fallback: T): T | undefined {
    // fallback is read at call time only; callers should pass a stable value.
    return useLive(() => getSetting<T>(key, fallback), [key]);
}
