import { describe, expect, it } from 'vitest';
import { getCountdown, isValidExamTarget } from '@/utils/countdown';

const now = new Date(2026, 10, 15, 10, 0); // 15 Nov 2026, 10:00 local

describe('getCountdown', () => {
    it('asks for a date when nothing is set', () => {
        expect(getCountdown(undefined, now)).toEqual({ status: 'unset' });
        expect(getCountdown({ name: '  ', date: '2027-05-23' }, now)).toEqual({ status: 'unset' });
        expect(getCountdown({ name: 'Prelims', date: 'garbage' }, now)).toEqual({ status: 'unset' });
    });

    it('counts whole days to an upcoming exam', () => {
        expect(getCountdown({ name: 'Prelims', date: '2026-11-16' }, now)).toEqual({ status: 'upcoming', days: 1 });
        expect(getCountdown({ name: 'Prelims', date: '2027-05-23' }, now)).toEqual({ status: 'upcoming', days: 189 });
    });

    it('reports exam day', () => {
        expect(getCountdown({ name: 'Prelims', date: '2026-11-15' }, now)).toEqual({ status: 'today' });
    });

    it('reports a past exam as past, never as exam day (old bug: "0 Exam Day!" forever)', () => {
        expect(getCountdown({ name: 'UPSC CSE 2026', date: '2026-05-25' }, now)).toEqual({ status: 'past', daysAgo: 174 });
    });

    it('does not tick over early near midnight', () => {
        const lateNight = new Date(2026, 10, 15, 23, 59);
        expect(getCountdown({ name: 'Prelims', date: '2026-11-16' }, lateNight)).toEqual({ status: 'upcoming', days: 1 });
    });
});

describe('isValidExamTarget', () => {
    it('accepts a name and a real date', () => {
        expect(isValidExamTarget({ name: 'SSC CGL Tier 1', date: '2027-06-10' })).toBe(true);
    });

    it.each([
        null,
        {},
        { name: '', date: '2027-06-10' },
        { name: 'x'.repeat(121), date: '2027-06-10' },
        { name: 'SSC', date: '2027-02-30' },
        { name: 'SSC', date: 20270610 },
    ])('rejects %j', value => {
        expect(isValidExamTarget(value)).toBe(false);
    });
});
