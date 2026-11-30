import type { TopicProgress } from '@/db/types';
import { daysBetweenKeys, parseLocalDateKey, toLocalDateKey } from '@/utils/date';
import type { FlatTopic } from './selectors';

// Spaced repetition intervals (in days) keyed by confidence rating (1..5).
// Matches the Study Methods guide: shaky topics return tomorrow, mastered ones stretch out.
const INTERVAL_BY_CONFIDENCE: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 1,
    2: 2,
    3: 3,
    4: 7,
    5: 14,
};

export const DEFAULT_REVIEW_DAYS = 3;

export function reviewIntervalDays(confidence: TopicProgress['confidence']): number {
    return confidence ? INTERVAL_BY_CONFIDENCE[confidence] : DEFAULT_REVIEW_DAYS;
}

export function addDaysToKey(dateKey: string, days: number): string {
    const parsed = parseLocalDateKey(dateKey);
    if (!parsed) return dateKey;
    return toLocalDateKey(new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() + days));
}

export function nextReviewDate(todayKey: string, confidence: TopicProgress['confidence']): string {
    return addDaysToKey(todayKey, reviewIntervalDays(confidence));
}

export function isReviewDue(progress: Pick<TopicProgress, 'status' | 'reviewOn'> | undefined, todayKey: string): boolean {
    if (!progress || progress.status !== 'done' || !progress.reviewOn) return false;
    return progress.reviewOn <= todayKey;
}

export interface ReviewItem {
    flat: FlatTopic;
    progress: TopicProgress;
    overdueDays: number;
}

/** Unique topics whose scheduled spaced-repetition review is due on or before todayKey (most overdue first). */
export function dueReviewTopics(
    flat: readonly FlatTopic[],
    progress: ReadonlyMap<string, TopicProgress>,
    todayKey: string,
): ReviewItem[] {
    const seen = new Set<string>();
    const out: ReviewItem[] = [];
    for (const item of flat) {
        if (seen.has(item.topic.id)) continue;
        seen.add(item.topic.id);
        const row = progress.get(item.topic.id);
        if (!isReviewDue(row, todayKey) || !row || !row.reviewOn) continue;
        const diff = daysBetweenKeys(row.reviewOn, todayKey) ?? 0;
        out.push({ flat: item, progress: row, overdueDays: Math.max(0, diff) });
    }
    return out.sort((a, b) => b.overdueDays - a.overdueDays || (a.progress.confidence ?? 3) - (b.progress.confidence ?? 3));
}

export interface StudySuggestion {
    kind: 'review' | 'continue';
    flat: FlatTopic;
    overdueDays?: number;
}

/**
 * Best syllabus topic to work on next when the planner has no pending task:
 * 1) Most overdue spaced-repetition review, else
 * 2) First in-progress topic (lowest confidence first).
 */
export function nextSyllabusSuggestion(
    flat: readonly FlatTopic[],
    progress: ReadonlyMap<string, TopicProgress>,
    todayKey: string,
): StudySuggestion | null {
    const due = dueReviewTopics(flat, progress, todayKey);
    if (due.length > 0) {
        return { kind: 'review', flat: due[0].flat, overdueDays: due[0].overdueDays };
    }
    const seen = new Set<string>();
    const inProgress: Array<{ flat: FlatTopic; confidence: number }> = [];
    for (const item of flat) {
        if (seen.has(item.topic.id)) continue;
        seen.add(item.topic.id);
        const row = progress.get(item.topic.id);
        if (row?.status === 'in-progress') {
            inProgress.push({ flat: item, confidence: row.confidence ?? 3 });
        }
    }
    if (inProgress.length === 0) return null;
    inProgress.sort((a, b) => a.confidence - b.confidence);
    return { kind: 'continue', flat: inProgress[0].flat };
}
