import { describe, expect, it } from 'vitest';
import type { PlannerTask, TopicProgress } from '@/db/types';
import { nextSyllabusSuggestion } from '@/domain/exam/revision';
import type { FlatTopic } from '@/domain/exam/selectors';
import { buildToday, capFor, nextNewTopic, tasksForToday, type TodayInput } from '@/domain/planner/today';

const TODAY = '2026-12-06';
const ft = (id: string): FlatTopic => ({
    stageId: 's', stageName: 'S', paperId: 'p', paperName: 'P', subjectId: 'sub', subjectName: 'Polity',
    topic: { id, name: `Topic ${id}`, tags: [], subtopics: [] },
});
const flat = ['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8'].map(ft);
const prog = (topicId: string, p: Partial<TopicProgress>): [string, TopicProgress] => [topicId, {
    id: `x:${topicId}`, examId: 'x', topicId, status: 'done', confidence: 3, reviewOn: null, updatedAt: 0, deletedAt: null, ...p,
}];
const task = (id: string, p: Partial<PlannerTask> = {}): PlannerTask => ({
    id, title: id, minutes: 30, kind: 'custom', list: 'today', dateKey: TODAY, status: 'pending', examId: null, topicId: null,
    subject: '', notes: '', order: 1, dependsOn: [], source: 'user', confidence: null, doneAt: null, createdAt: 1, updatedAt: 1,
    deletedAt: null, ...p,
});
const base = (p: Partial<TodayInput> = {}): TodayInput => ({
    todayKey: TODAY, examId: 'x', flat, progress: new Map(), tasks: [], day: null, dailyMinutes: 120,
    daysSinceLastActive: 0, energy: 'normal', ...p,
});
const keys = (r: ReturnType<typeof buildToday>) => r.cards.map(c => c.key);

describe('buildToday', () => {
    it('puts reviews most overdue first, then the next new topic', () => {
        const progress = new Map([prog('t2', { reviewOn: '2026-12-05' }), prog('t1', { reviewOn: '2026-12-01' }), prog('t3', { status: 'in-progress' })]);
        const r = buildToday(base({ progress }));
        expect(keys(r)).toEqual(['r:x:t1', 'r:x:t2', 'n:x:t4']);
        expect(r.cards[0].overdueDays).toBe(5);
    });

    it('never builds more than five cards and rolls the rest into overflow without an overdue flag', () => {
        const progress = new Map(flat.slice(0, 7).map(f => prog(f.topic.id, { reviewOn: '2026-12-01' })));
        const r = buildToday(base({ progress, dailyMinutes: 600 }));
        expect(r.cards).toHaveLength(5);
        expect(r.overflow.length).toBe(3);
        expect(JSON.stringify(r)).not.toMatch(/overdue":true|late/i);
    });

    it('stops at the daily minutes cap', () => {
        const progress = new Map(flat.slice(0, 4).map(f => prog(f.topic.id, { reviewOn: '2026-12-01' })));
        const r = buildToday(base({ progress, dailyMinutes: 30 }));
        expect(r.cards).toHaveLength(2); // two 15 minute reviews fill 30
        expect(r.overflow.length).toBeGreaterThan(0);
    });

    it('always keeps the first card even when it is longer than the cap', () => {
        const r = buildToday(base({ tasks: [task('big', { minutes: 300 })], dailyMinutes: 60 }));
        expect(keys(r)[0]).toBe('t:big');
    });

    it('filters dismissed and done derived keys and moves to the next new topic', () => {
        const progress = new Map([prog('t1', { reviewOn: '2026-12-01' })]);
        const r = buildToday(base({ progress, day: { dismissed: ['n:x:t2'], doneKeys: ['r:x:t1'] } }));
        expect(keys(r)).toEqual(['n:x:t3']);
    });

    it('welcome-back after a gap is lighter: two reviews, three cards, smaller cap', () => {
        const progress = new Map(flat.slice(0, 5).map(f => prog(f.topic.id, { reviewOn: '2026-12-01' })));
        const r = buildToday(base({ progress, daysSinceLastActive: 4, dailyMinutes: 600 }));
        expect(r.welcomeBack).toBe(true);
        expect(r.cards.length).toBeLessThanOrEqual(3);
        expect(r.cards.filter(c => c.kind === 'review').length).toBe(2);
        expect(buildToday(base({ progress, daysSinceLastActive: 2, dailyMinutes: 600 })).welcomeBack).toBe(false);
    });

    it('low energy halves the cap and limits to three cards', () => {
        expect(capFor(120, 'low', false)).toBe(60);
        expect(capFor(120, 'normal', true)).toBe(72);
        const progress = new Map(flat.slice(0, 5).map(f => prog(f.topic.id, { reviewOn: '2026-12-01' })));
        expect(buildToday(base({ progress, energy: 'low', dailyMinutes: 600 })).cards.length).toBe(3);
    });

    it('no exam: only custom tasks', () => {
        const r = buildToday(base({ examId: null, flat: [], tasks: [task('a'), task('b', { order: 2 })] }));
        expect(keys(r)).toEqual(['t:a', 't:b']);
        expect(buildToday(base({ examId: null, flat: [] })).cards).toEqual([]);
    });

    it('rollover: a plan for yesterday shows up today, a future one does not', () => {
        const tasks = [task('old', { dateKey: '2026-12-05' }), task('next', { dateKey: '2026-12-07' }), task('bl', { list: 'backlog', dateKey: null })];
        expect(tasksForToday(tasks, TODAY).map(t => t.id)).toEqual(['old']);
        expect(keys(buildToday(base({ tasks, flat: [], examId: null })))).toEqual(['t:old']);
    });

    it('P0 End Day: after the day ends a new day builds a fresh list with no stored plan and no AI', () => {
        // Yesterday: user ended the day with one unfinished task (rolled to today by endDay) and one done card.
        const yesterday = '2026-12-05';
        const tasks = [task('open', { dateKey: TODAY })];
        const progress = new Map([prog('t1', { reviewOn: '2026-12-06' })]);
        const dayYesterday = { dismissed: ['n:x:t2'], doneKeys: ['r:x:t1'] };
        // Yesterday's dismissals and done keys belong to yesterday's day row only.
        const fresh = buildToday(base({ todayKey: TODAY, tasks, progress, day: null }));
        expect(keys(fresh)).toEqual(['r:x:t1', 't:open', 'n:x:t2']);
        const stillYesterday = buildToday(base({ todayKey: yesterday, tasks, progress, day: dayYesterday }));
        expect(keys(stillYesterday)).toEqual(['n:x:t3']); // task is dated today, review not due yet
    });

    it('marks a task locked while its dependency is pending and skips it for nextCard', () => {
        const tasks = [task('b', { dependsOn: ['a'], order: 1 }), task('a', { order: 2 })];
        const r = buildToday(base({ tasks, examId: null, flat: [] }));
        expect(r.cards.find(c => c.key === 't:b')?.locked).toBe(true);
        expect(r.nextCard?.key).toBe('t:a');
    });

    it('does not duplicate a topic that has a stored task today', () => {
        const progress = new Map([prog('t1', { reviewOn: '2026-12-01' })]);
        const r = buildToday(base({ progress, tasks: [task('x', { kind: 'topic', examId: 'x', topicId: 't1' })] }));
        expect(keys(r)).toContain('t:x');
        expect(keys(r)).not.toContain('r:x:t1');
    });

    it('agrees with nextSyllabusSuggestion ordering for the first review or in-progress topic', () => {
        const withReview = new Map([prog('t2', { reviewOn: '2026-12-01' }), prog('t3', { status: 'in-progress' })]);
        expect(buildToday(base({ progress: withReview })).nextCard?.topicId).toBe(nextSyllabusSuggestion(flat, withReview, TODAY)?.flat.topic.id);
    });
});

describe('nextNewTopic', () => {
    it('is the first not-started topic in syllabus order and honours skip', () => {
        const progress = new Map([prog('t1', {}), prog('t2', { status: 'in-progress' })]);
        expect(nextNewTopic(flat, progress)?.topic.id).toBe('t3');
        expect(nextNewTopic(flat, progress, new Set(['t3']))?.topic.id).toBe('t4');
        expect(nextNewTopic([], new Map())).toBeNull();
    });
});
