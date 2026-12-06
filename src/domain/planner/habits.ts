import { addDaysToKey } from '@/domain/exam/revision';

/** The last n day keys ending on (and including) todayKey, oldest first. */
export function lastNDays(todayKey: string, n: number): string[] {
    const out: string[] = [];
    for (let i = n - 1; i >= 0; i--) out.push(addDaysToKey(todayKey, -i));
    return out;
}

/** Adds the day when absent, removes it when present. Result is sorted and unique. */
export function toggleHabitDay(history: readonly string[], dateKey: string): string[] {
    const set = new Set(history);
    if (set.has(dateKey)) set.delete(dateKey);
    else set.add(dateKey);
    return [...set].sort();
}
