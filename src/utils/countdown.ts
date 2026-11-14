import type { ExamTarget } from '@/types/tracker';
import { daysBetweenKeys, toLocalDateKey } from './date';

export type { ExamTarget };

export type Countdown =
    | { status: 'unset' }
    | { status: 'upcoming'; days: number }
    | { status: 'today' }
    | { status: 'past'; daysAgo: number };

/**
 * Countdown state for an exam target. A past date is reported as `past`
 * (never as "Exam Day"), so the UI can ask for the next date.
 */
export function getCountdown(target: ExamTarget | null | undefined, now: Date = new Date()): Countdown {
    if (!target || !target.name.trim()) return { status: 'unset' };
    const days = daysBetweenKeys(toLocalDateKey(now), target.date);
    if (days === null) return { status: 'unset' };
    if (days > 0) return { status: 'upcoming', days };
    if (days === 0) return { status: 'today' };
    return { status: 'past', daysAgo: -days };
}

export function isValidExamTarget(value: unknown): value is ExamTarget {
    if (!value || typeof value !== 'object') return false;
    const v = value as Record<string, unknown>;
    return (
        typeof v.name === 'string' &&
        v.name.trim().length > 0 &&
        v.name.length <= 120 &&
        typeof v.date === 'string' &&
        daysBetweenKeys(v.date, v.date) === 0
    );
}
