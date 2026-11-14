import { describe, expect, it } from 'vitest';
import type { ExamPack } from '@/domain/exam/schema';
import type { Target } from '@/db/types';
import { formatDateKey, hoursPerDayFromWeekly, plannerDefaults, syllabusText } from '@/domain/planner/profileBridge';

const src = [{ url: 'https://example.gov.in/x', title: 'Notice', accessed: '2026-01-01' }];
const pack: ExamPack = {
    schemaVersion: 1, id: 'upsc-cse', name: 'Civil Services Examination', shortName: 'UPSC CSE', body: 'UPSC', family: 'upsc',
    officialSite: null,
    stages: [
        { id: 'prelims', name: 'Preliminary', shortName: 'Prelims', papers: [{
            id: 'gs1', name: 'GS 1', marks: null, durationMin: null, questions: null, negativeMarking: null, qualifying: false, mode: 'objective',
            subjects: [
                { id: 'polity', name: 'Polity', topics: [
                    { id: 'const', name: 'Constitution', tags: [], subtopics: ['Preamble', 'Rights'] },
                    { id: 'gov', name: 'Governance', tags: [], subtopics: [] },
                ] },
            ],
        }] },
        { id: 'mains', name: 'Mains', papers: [] },
    ],
    cycles: [{ year: 2027, stageDates: { prelims: '2027-05-23', mains: '2027-09-18' }, sources: src }],
    sources: [], lastVerified: null, origin: 'curated',
};
const target = (over: Partial<Target> = {}): Target => ({
    id: 't1', examId: 'upsc-cse', cycleYear: null, stageFocus: null, dateOverride: null, priority: 0,
    weeklyHours: null, createdAt: 0, updatedAt: 0, deletedAt: null, ...over,
});

describe('plannerDefaults', () => {
    it('builds goal with stage and date, and the syllabus text', () => {
        const d = plannerDefaults({ name: ' Asha ', target: target(), pack, todayKey: '2026-11-15' });
        expect(d.name).toBe('Asha');
        expect(d.mainGoal).toBe('Clear UPSC CSE Prelims by 23 May 2027');
        expect(d.examDateKey).toBe('2027-05-23');
        expect(d.stageId).toBe('prelims');
        expect(d.examId).toBe('upsc-cse');
        expect(d.syllabus).toContain('Polity:');
        expect(d.syllabus).toContain('- Constitution (Preamble; Rights)');
        expect(d.syllabus).toContain('- Governance');
    });

    it('falls back to a plain goal without a date', () => {
        const d = plannerDefaults({ name: null, target: target(), pack, todayKey: '2028-01-01' });
        expect(d.mainGoal).toBe('Prepare for UPSC CSE');
        expect(d.examDateKey).toBeNull();
        expect(d.name).toBe('');
    });

    it('uses the date override and stage focus', () => {
        const d = plannerDefaults({ name: 'A', target: target({ dateOverride: '2027-01-10', stageFocus: 'mains' }), pack, todayKey: '2026-11-15' });
        expect(d.mainGoal).toBe('Clear UPSC CSE Mains by 10 Jan 2027');
    });

    it('works without a pack', () => {
        const d = plannerDefaults({ name: 'A', target: target({ examId: 'x' }), pack: null, todayKey: '2026-11-15' });
        expect(d.mainGoal).toBe('Prepare for x');
        expect(d.syllabus).toBe('');
    });
});

describe('hoursPerDayFromWeekly', () => {
    it('rounds to 0.5 and clamps 1..14, default 4', () => {
        expect(hoursPerDayFromWeekly(null)).toBe(4);
        expect(hoursPerDayFromWeekly(0)).toBe(4);
        expect(hoursPerDayFromWeekly(35)).toBe(5);
        expect(hoursPerDayFromWeekly(25)).toBe(3.5);
        expect(hoursPerDayFromWeekly(2)).toBe(1);
        expect(hoursPerDayFromWeekly(200)).toBe(14);
    });
});

describe('syllabusText', () => {
    it('caps the length on a line boundary', () => {
        const stage = {
            id: 's', name: 'S', papers: [{
                id: 'p', name: 'P', marks: null, durationMin: null, questions: null, negativeMarking: null, qualifying: false, mode: 'objective' as const,
                subjects: [{ id: 'a', name: 'A', topics: Array.from({ length: 500 }, (_, i) => ({ id: `t${i}`, name: `Topic number ${i}`, tags: [], subtopics: ['x', 'y'] })) }],
            }],
        };
        const text = syllabusText(stage);
        expect(text.length).toBeLessThanOrEqual(4000);
        expect(text.endsWith(')')).toBe(true);
    });
});

describe('formatDateKey', () => {
    it('formats and passes through bad input', () => {
        expect(formatDateKey('2027-05-03')).toBe('3 May 2027');
        expect(formatDateKey('nope')).toBe('nope');
    });
});
