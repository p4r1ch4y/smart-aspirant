import { describe, expect, it } from 'vitest';
import { parseTaskLocal } from '@/domain/planner/parseTask';

const TODAY = '2026-12-06'; // a Sunday

describe('parseTaskLocal', () => {
    it('reads "tomorrow 30m polity"', () => {
        expect(parseTaskLocal('tomorrow 30m polity', TODAY)).toEqual({ title: 'polity', minutes: 30, dateKey: '2026-12-07', subject: 'polity' });
    });
    it('reads "today 1h economy"', () => {
        expect(parseTaskLocal('today 1h economy', TODAY)).toEqual({ title: 'economy', minutes: 60, dateKey: TODAY, subject: 'economy' });
    });
    it('reads durations with a space and fractions', () => {
        expect(parseTaskLocal('Revise modern history 1.5 hours', TODAY)).toMatchObject({ title: 'Revise modern history', minutes: 90, dateKey: TODAY, subject: '' });
        expect(parseTaskLocal('45 min geography', TODAY)?.minutes).toBe(45);
    });
    it('reads weekday names as the next occurrence', () => {
        expect(parseTaskLocal('friday 20m maths', TODAY)?.dateKey).toBe('2026-12-11');
        expect(parseTaskLocal('sun 20m maths', TODAY)?.dateKey).toBe('2026-12-13');
    });
    it('returns null when only a duration is given', () => {
        expect(parseTaskLocal('2h', TODAY)).toBeNull();
    });
    it('returns null for empty, whitespace and nonsense', () => {
        expect(parseTaskLocal('', TODAY)).toBeNull();
        expect(parseTaskLocal('   ', TODAY)).toBeNull();
        expect(parseTaskLocal('asdf qwer', TODAY)).toBeNull();
        expect(parseTaskLocal('x'.repeat(300), TODAY)).toBeNull();
    });
    it('rejects an absurd duration instead of guessing', () => {
        expect(parseTaskLocal('99999m polity', TODAY)).toBeNull();
    });
});
