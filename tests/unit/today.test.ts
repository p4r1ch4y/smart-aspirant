import { describe, expect, it } from 'vitest';
import {
    barPercent, dayLabel, daysLeft, firstName, formatMinutes, greetingFor, lastDayKeys, pickByDay, planDayKey,
    unifiedStreak, unifiedTodayMinutes, weeklyMinutes,
} from '@/components/today/helpers';

describe('today helpers', () => {
    it('greets by hour', () => {
        expect(greetingFor(5)).toBe('Good morning');
        expect(greetingFor(12)).toBe('Good afternoon');
        expect(greetingFor(18)).toBe('Good evening');
        expect(greetingFor(23)).toBe('Burning the midnight oil');
        expect(greetingFor(2)).toBe('Burning the midnight oil');
    });

    it('takes the first usable name', () => {
        expect(firstName(undefined, '  Asha Rao ')).toBe('Asha');
        expect(firstName('', null)).toBe('Aspirant');
    });

    it('counts days left', () => {
        expect(daysLeft('2026-11-15', '2026-11-15')).toBe(0);
        expect(daysLeft('2026-12-01', '2026-11-15')).toBe(16);
        expect(daysLeft('bad', '2026-11-15')).toBeNull();
    });

    it('builds seven day keys across a month boundary', () => {
        const keys = lastDayKeys('2026-03-02');
        expect(keys).toHaveLength(7);
        expect(keys[0]).toBe('2026-02-24');
        expect(keys[6]).toBe('2026-03-02');
    });

    it('labels days', () => {
        expect(dayLabel('2026-11-12')).toBe('Thu 12 Nov');
    });

    it('reads plan day keys', () => {
        expect(planDayKey({ id: '2026-11-12' })).toBe('2026-11-12');
        expect(planDayKey({ id: 'x', date: '2026-11-12T08:00:00' })).toBe('2026-11-12');
        expect(planDayKey({ id: 'x' })).toBeNull();
        expect(planDayKey(null)).toBeNull();
    });

    it('aggregates sessions and completed planner minutes', () => {
        const history = [
            { id: '2026-11-14', tasks: [{ status: 'COMPLETED', durationMinutes: 30 }, { status: 'PENDING', durationMinutes: 99 }] },
            { id: '2026-10-01', tasks: [{ status: 'COMPLETED', durationMinutes: 500 }] },
        ];
        const current = { id: '2026-11-15', tasks: [{ status: 'COMPLETED', durationMinutes: 20 }, { status: 'SKIPPED', durationMinutes: 10 }] };
        const days = weeklyMinutes(
            '2026-11-15',
            [{ dateKey: '2026-11-15', minutes: 25 }, { dateKey: '2026-11-14', minutes: 15 }, { dateKey: '2026-01-01', minutes: 60 }],
            [...history, current],
        );
        expect(days).toHaveLength(7);
        expect(days[6]).toMatchObject({ key: '2026-11-15', minutes: 45, isToday: true });
        expect(days[5].minutes).toBe(45);
        expect(days[0].minutes).toBe(0);
    });

    it('does not double count a plan present twice', () => {
        const p = { id: '2026-11-15', tasks: [{ status: 'COMPLETED', durationMinutes: 20 }] };
        expect(weeklyMinutes('2026-11-15', [], [p, p])[6].minutes).toBe(20);
    });

    it('sizes bars', () => {
        expect(barPercent(0, 60)).toBe(0);
        expect(barPercent(1, 600)).toBe(6);
        expect(barPercent(60, 60)).toBe(100);
        expect(barPercent(5, 0)).toBe(0);
    });

    it('formats minutes', () => {
        expect(formatMinutes(45)).toBe('45 min');
        expect(formatMinutes(120)).toBe('2 h');
        expect(formatMinutes(95)).toBe('1 h 35 min');
    });

    it('picks deterministically by day', () => {
        const items = ['a', 'b', 'c'];
        expect(pickByDay(items, new Date(2026, 0, 1))).toBe('a');
        expect(pickByDay(items, new Date(2026, 0, 2))).toBe('b');
        expect(pickByDay(items, new Date(2026, 0, 4))).toBe('a');
        expect(pickByDay([], new Date())).toBeNull();
    });

    it('unifies today minutes and streak across Focus sessions and Planner tasks without double-counting', () => {
        const plans = [
            { id: '2026-11-30', tasks: [{ status: 'COMPLETED', durationMinutes: 30 }] },
            { id: '2026-12-01', tasks: [{ status: 'COMPLETED', durationMinutes: 45 }] },
        ];
        const sessions = [
            { dateKey: '2026-12-01', minutes: 45, source: 'planner' },
            { dateKey: '2026-12-01', minutes: 25, source: 'timer' },
        ];
        expect(unifiedTodayMinutes('2026-12-01', sessions, plans)).toBe(70);
        expect(unifiedStreak('2026-12-01', sessions, plans)).toBe(2);
    });
});
