import { describe, expect, it } from 'vitest';
import type { TopicProgress } from '@/db/types';
import type { FlatTopic } from '@/domain/exam/selectors';
import {
    dueReviewTopics,
    isReviewDue,
    nextReviewDate,
    nextSyllabusSuggestion,
    reviewIntervalDays,
} from '@/domain/exam/revision';

const makeFlat = (id: string, name = id): FlatTopic => ({
    stageId: 's1',
    stageName: 'Stage 1',
    paperId: 'p1',
    paperName: 'Paper 1',
    subjectId: 'sub1',
    subjectName: 'Polity',
    topic: { id, name, tags: [], subtopics: [] },
});

const makeProgress = (
    topicId: string,
    status: TopicProgress['status'],
    confidence: TopicProgress['confidence'] = null,
    reviewOn: string | null = null,
): TopicProgress => ({
    id: `upsc:${topicId}`,
    examId: 'upsc',
    topicId,
    status,
    confidence,
    reviewOn,
    updatedAt: 1,
    deletedAt: null,
});

describe('spaced repetition revision helpers', () => {
    it('scales intervals by confidence', () => {
        expect(reviewIntervalDays(1)).toBe(1);
        expect(reviewIntervalDays(2)).toBe(2);
        expect(reviewIntervalDays(3)).toBe(3);
        expect(reviewIntervalDays(4)).toBe(7);
        expect(reviewIntervalDays(5)).toBe(14);
        expect(reviewIntervalDays(null)).toBe(3);
        expect(nextReviewDate('2026-12-01', 4)).toBe('2026-12-08');
    });

    it('detects due reviews only for done topics with reviewOn <= todayKey', () => {
        expect(isReviewDue(makeProgress('t1', 'done', 3, '2026-12-01'), '2026-12-01')).toBe(true);
        expect(isReviewDue(makeProgress('t1', 'done', 3, '2026-11-29'), '2026-12-01')).toBe(true);
        expect(isReviewDue(makeProgress('t1', 'done', 3, '2026-12-02'), '2026-12-01')).toBe(false);
        expect(isReviewDue(makeProgress('t1', 'in-progress', 3, '2026-11-29'), '2026-12-01')).toBe(false);
    });

    it('orders due reviews most-overdue first and deduplicates repeated topics', () => {
        const flat = [makeFlat('a', 'A'), makeFlat('a', 'A'), makeFlat('b', 'B')];
        const map = new Map<string, TopicProgress>([
            ['a', makeProgress('a', 'done', 4, '2026-11-30')],
            ['b', makeProgress('b', 'done', 2, '2026-11-28')],
        ]);
        const due = dueReviewTopics(flat, map, '2026-12-01');
        expect(due.map(d => d.flat.topic.id)).toEqual(['b', 'a']);
        expect(due[0].overdueDays).toBe(3);
    });

    it('suggests due reviews before in-progress topics, and falls back to lowest confidence in-progress', () => {
        const flat = [makeFlat('a', 'Alpha'), makeFlat('b', 'Beta'), makeFlat('c', 'Gamma')];
        const progressOnly = new Map<string, TopicProgress>([
            ['a', makeProgress('a', 'in-progress', 4, null)],
            ['b', makeProgress('b', 'in-progress', 1, null)],
        ]);
        expect(nextSyllabusSuggestion(flat, progressOnly, '2026-12-01')).toMatchObject({
            kind: 'continue',
            flat: { topic: { id: 'b' } },
        });

        const withDue = new Map<string, TopicProgress>([
            ...progressOnly,
            ['c', makeProgress('c', 'done', 2, '2026-12-01')],
        ]);
        expect(nextSyllabusSuggestion(flat, withDue, '2026-12-01')).toMatchObject({
            kind: 'review',
            flat: { topic: { id: 'c' } },
        });
    });
});
