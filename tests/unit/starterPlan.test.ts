import { describe, expect, it } from 'vitest';
import type { ExamPack } from '@/domain/exam/schema';
import { TaskStatus } from '@/types/tracker';
import { TOPIC_SEP, buildStarterRoadmap, firstDayTasks, planWeeks } from '@/domain/planner/starterPlan';

function makePack(): ExamPack {
    const topics = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i}`, name: `${prefix.toUpperCase()} ${i}`, tags: [], subtopics: [] }));
    return {
        schemaVersion: 1, id: 'x', name: 'X', shortName: 'X', body: 'B', family: 'ssc', officialSite: null,
        stages: [
            { id: 't1', name: 'Tier 1', papers: [{
                id: 'p', name: 'P', marks: null, durationMin: null, questions: null, negativeMarking: null, qualifying: false, mode: 'objective',
                subjects: [
                    { id: 'math', name: 'Maths', topics: topics('m', 4) },
                    { id: 'eng', name: 'English', topics: topics('e', 2) },
                ],
            }] },
            { id: 't2', name: 'Tier 2', papers: [] },
        ],
        cycles: [], sources: [], lastVerified: null, origin: 'curated',
    };
}

describe('planWeeks', () => {
    it('defaults to 12 weeks without a usable date', () => {
        expect(planWeeks('2026-11-15')).toBe(12);
        expect(planWeeks('2026-11-15', '2026-11-01')).toBe(12);
    });
    it('rounds up and clamps', () => {
        expect(planWeeks('2026-11-15', '2026-12-01')).toBe(3);
        expect(planWeeks('2026-11-15', '2030-01-01')).toBe(52);
    });
});

describe('buildStarterRoadmap', () => {
    it('round-robins subjects, first week ACTIVE, rest LOCKED', () => {
        const r = buildStarterRoadmap({ pack: makePack(), stageId: 't1', startKey: '2026-11-15', examDateKey: '2026-12-27', hoursPerDay: 4 });
        // 6 topics over 6 weeks, one per week, alternating subjects.
        expect(r).toHaveLength(6);
        expect(r.map(i => i.subject)).toEqual(['Maths', 'English', 'Maths', 'English', 'Maths', 'Maths']);
        expect(r[0].status).toBe('ACTIVE');
        expect(r.slice(1).every(i => i.status === 'LOCKED')).toBe(true);
        expect(r.map(i => i.week)).toEqual([1, 2, 3, 4, 5, 6]);
        expect(r[0].id).toBe('week-0');
    });

    it('groups topics when there are fewer weeks than topics', () => {
        const r = buildStarterRoadmap({ pack: makePack(), stageId: 't1', startKey: '2026-11-15', examDateKey: '2026-11-29', hoursPerDay: 3 });
        expect(r).toHaveLength(2);
        expect(r[0].topic.split(TOPIC_SEP)).toHaveLength(3);
        expect(r[0].subject).toBe('Maths + English');
        expect(r[0].description).toContain('21 hours');
    });

    it('uses 12 weeks when there is no date and is deterministic', () => {
        const a = buildStarterRoadmap({ pack: makePack(), startKey: '2026-11-15', hoursPerDay: 4 });
        const b = buildStarterRoadmap({ pack: makePack(), startKey: '2026-11-15', hoursPerDay: 4 });
        expect(a).toEqual(b);
        expect(a).toHaveLength(6);
    });

    it('returns a single ACTIVE item when there is nothing to spread', () => {
        const noPack = buildStarterRoadmap({ pack: null, startKey: '2026-11-15', hoursPerDay: 2 });
        const emptyStage = buildStarterRoadmap({ pack: makePack(), stageId: 't2', startKey: '2026-11-15', hoursPerDay: 2 });
        for (const r of [noPack, emptyStage]) {
            expect(r).toHaveLength(1);
            expect(r[0].status).toBe('ACTIVE');
        }
    });
});

describe('firstDayTasks', () => {
    it('builds up to two core tasks plus an optional one from week 1', () => {
        const r = buildStarterRoadmap({ pack: makePack(), stageId: 't1', startKey: '2026-11-15', examDateKey: '2026-11-29', hoursPerDay: 4 });
        const tasks = firstDayTasks(r, 4);
        expect(tasks.map(t => t.type)).toEqual(['CORE', 'CORE', 'OPTIONAL']);
        expect(tasks[0].topic).toBe('M 0');
        expect(tasks.every(t => t.status === TaskStatus.PENDING)).toBe(true);
        expect(new Set(tasks.map(t => t.id)).size).toBe(tasks.length);
        expect(tasks[0].durationMinutes).toBeGreaterThanOrEqual(30);
        expect(tasks[0].durationMinutes).toBeLessThanOrEqual(90);
    });

    it('returns nothing for an empty roadmap', () => {
        expect(firstDayTasks([])).toEqual([]);
    });
});
