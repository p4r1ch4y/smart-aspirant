import type { PlannerDay, PlannerTask, TopicProgress } from '@/db/types';
import { dueReviewTopics } from '@/domain/exam/revision';
import type { FlatTopic } from '@/domain/exam/selectors';
import { MINUTES_PER_TOPIC } from './pace';
import { isLocked } from './tasks';

export const REVIEW_MINUTES = 15;
export const NEW_TOPIC_MINUTES = MINUTES_PER_TOPIC;
export const DEFAULT_DAILY_MINUTES = 120;
export const MAX_CARDS = 5;
export const LIGHT_MAX_CARDS = 3;
export const WELCOME_BACK_AFTER_DAYS = 3;

export type TodayCardKind = 'review' | 'task' | 'new';

export interface TodayCard {
    /** `r:<examId>:<topicId>` review, `n:<examId>:<topicId>` next new topic, `t:<taskId>` stored task. */
    key: string;
    kind: TodayCardKind;
    title: string;
    minutes: number;
    subject: string;
    examId: string | null;
    topicId: string | null;
    /** Stored task id; null for derived cards. */
    taskId: string | null;
    /** Waiting on an unfinished dependency. */
    locked: boolean;
    /** Days past the review date, for review cards. */
    overdueDays?: number;
}

export interface TodayInput {
    todayKey: string;
    examId: string | null;
    flat: readonly FlatTopic[];
    /** Progress by topic id. */
    progress: ReadonlyMap<string, TopicProgress>;
    tasks: readonly PlannerTask[];
    day: Pick<PlannerDay, 'dismissed' | 'doneKeys'> | null;
    dailyMinutes: number;
    /** Whole days since the user last studied; null when unknown or never. */
    daysSinceLastActive: number | null;
    energy: 'low' | 'normal';
}

export interface TodayResult {
    cards: TodayCard[];
    /** Cards that did not fit today's minutes. Shown quietly, never marked overdue. */
    overflow: TodayCard[];
    welcomeBack: boolean;
    /** First card that can be started now. */
    nextCard: TodayCard | null;
}

/** First not-started topic in syllabus order, skipping the given topic ids. */
export function nextNewTopic(
    flat: readonly FlatTopic[],
    progress: ReadonlyMap<string, TopicProgress>,
    skip: ReadonlySet<string> = new Set(),
): FlatTopic | null {
    for (const item of flat) {
        if (skip.has(item.topic.id)) continue;
        const status = progress.get(item.topic.id)?.status ?? 'not-started';
        if (status === 'not-started') return item;
    }
    return null;
}

/** Minutes the Today list may use. Low energy and a welcome-back day are lighter. */
export function capFor(dailyMinutes: number, energy: 'low' | 'normal', welcomeBack: boolean): number {
    const base = Number.isFinite(dailyMinutes) && dailyMinutes > 0 ? dailyMinutes : DEFAULT_DAILY_MINUTES;
    return Math.round(base * (energy === 'low' ? 0.5 : 1) * (welcomeBack ? 0.6 : 1));
}

/** Tasks planned for today, plus earlier pending ones that have not been rolled forward yet. */
export function tasksForToday(tasks: readonly PlannerTask[], todayKey: string): PlannerTask[] {
    return tasks
        .filter(t => t.deletedAt === null && t.list === 'today' && t.status === 'pending' && t.dateKey !== null && t.dateKey <= todayKey)
        .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
}

/**
 * Builds today's list from shared data. Nothing here is stored or asks AI: reviews due, then the user's own
 * tasks, then the next new topic. A new day has a new day key, so yesterday's list never carries over.
 */
export function buildToday(input: TodayInput): TodayResult {
    const { todayKey, examId, flat, progress, tasks, day, dailyMinutes, daysSinceLastActive, energy } = input;
    const hidden = new Set([...(day?.dismissed ?? []), ...(day?.doneKeys ?? [])]);
    const welcomeBack = daysSinceLastActive !== null && daysSinceLastActive >= WELCOME_BACK_AFTER_DAYS;
    const light = welcomeBack || energy === 'low';

    const mine = tasksForToday(tasks, todayKey);
    const taskTopics = new Set(mine.map(t => t.topicId).filter((id): id is string => !!id));

    const all: TodayCard[] = [];
    if (examId) {
        for (const r of dueReviewTopics(flat, progress, todayKey)) {
            const key = `r:${examId}:${r.flat.topic.id}`;
            if (hidden.has(key) || taskTopics.has(r.flat.topic.id)) continue;
            all.push({
                key, kind: 'review', title: r.flat.topic.name, minutes: REVIEW_MINUTES, subject: r.flat.subjectName,
                examId, topicId: r.flat.topic.id, taskId: null, locked: false, overdueDays: r.overdueDays,
            });
        }
    }
    const reviews = light ? all.slice(0, 2) : all;
    const cards: TodayCard[] = [...reviews];
    for (const t of mine) {
        cards.push({
            key: `t:${t.id}`, kind: 'task', title: t.title, minutes: t.minutes, subject: t.subject,
            examId: t.examId, topicId: t.topicId, taskId: t.id, locked: isLocked(t, tasks),
        });
    }
    if (examId) {
        const skip = new Set([...taskTopics]);
        for (const key of hidden) {
            const m = /^n:[^:]+:(.+)$/.exec(key);
            if (m) skip.add(m[1]);
        }
        const fresh = nextNewTopic(flat, progress, skip);
        if (fresh) {
            cards.push({
                key: `n:${examId}:${fresh.topic.id}`, kind: 'new', title: fresh.topic.name, minutes: NEW_TOPIC_MINUTES,
                subject: fresh.subjectName, examId, topicId: fresh.topic.id, taskId: null, locked: false,
            });
        }
    }

    const cap = capFor(dailyMinutes, energy, welcomeBack);
    const maxCards = light ? LIGHT_MAX_CARDS : MAX_CARDS;
    const shown: TodayCard[] = [];
    const overflow: TodayCard[] = [];
    let used = 0;
    for (const card of cards) {
        // The first card always fits, so a long task never leaves the day empty.
        if (shown.length < maxCards && (shown.length === 0 || used + card.minutes <= cap)) {
            shown.push(card);
            used += card.minutes;
        } else {
            overflow.push(card);
        }
    }
    return { cards: shown, overflow, welcomeBack, nextCard: shown.find(c => !c.locked) ?? null };
}
