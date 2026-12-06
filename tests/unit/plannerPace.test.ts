import { describe, expect, it } from 'vitest';
import { paceFor } from '@/domain/planner/pace';
import { lastNDays, toggleHabitDay } from '@/domain/planner/habits';

describe('paceFor', () => {
    it('is null without an exam date or when it has passed', () => {
        expect(paceFor({ topicsLeft: 100, daysToExam: null, dailyMinutes: 120 })).toBeNull();
        expect(paceFor({ topicsLeft: 100, daysToExam: 0, dailyMinutes: 120 })).toBeNull();
    });
    it('compares topics per day needed with what the daily minutes allow', () => {
        expect(paceFor({ topicsLeft: 60, daysToExam: 30, dailyMinutes: 120 })).toMatchObject({ needed: 2, capacity: 4, state: 'comfortable' });
        expect(paceFor({ topicsLeft: 110, daysToExam: 30, dailyMinutes: 120 })?.state).toBe('tight');
        expect(paceFor({ topicsLeft: 300, daysToExam: 30, dailyMinutes: 120 })?.state).toBe('stretch');
    });
    it('uses neutral wording', () => {
        const p = paceFor({ topicsLeft: 300, daysToExam: 30, dailyMinutes: 60 })!;
        expect(p.label).not.toMatch(/behind|overdue|late|red/i);
    });
    it('handles nothing left', () => {
        expect(paceFor({ topicsLeft: 0, daysToExam: 10, dailyMinutes: 60 })?.needed).toBe(0);
    });
});

describe('habit grid', () => {
    it('lastNDays includes today as the last day (regression: grid omitted today)', () => {
        const days = lastNDays('2026-12-06', 7);
        expect(days).toHaveLength(7);
        expect(days[6]).toBe('2026-12-06');
        expect(days[0]).toBe('2026-11-30');
    });
    it('crosses a year boundary', () => {
        expect(lastNDays('2027-01-02', 3)).toEqual(['2026-12-31', '2027-01-01', '2027-01-02']);
    });
    it('toggles a day on and off, keeping the list sorted', () => {
        const on = toggleHabitDay(['2026-12-06'], '2026-12-05');
        expect(on).toEqual(['2026-12-05', '2026-12-06']);
        expect(toggleHabitDay(on, '2026-12-06')).toEqual(['2026-12-05']);
    });
});
