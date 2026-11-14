import { describe, expect, it } from 'vitest';
import { daysBetweenKeys, parseLocalDateKey, toLocalDateKey } from '@/utils/date';

describe('toLocalDateKey', () => {
    it('uses the local calendar day, not UTC', () => {
        // 00:30 IST on 15 Nov is still 14 Nov in UTC.
        const justAfterMidnightIst = new Date('2026-11-14T19:00:00Z');
        expect(justAfterMidnightIst.toISOString().slice(0, 10)).toBe('2026-11-14');
        expect(toLocalDateKey(justAfterMidnightIst)).toBe('2026-11-15');
    });

    it('pads month and day', () => {
        expect(toLocalDateKey(new Date(2027, 0, 5))).toBe('2027-01-05');
    });
});

describe('parseLocalDateKey', () => {
    it('parses a valid key as local midnight', () => {
        const d = parseLocalDateKey('2027-05-23');
        expect(d?.getFullYear()).toBe(2027);
        expect(d?.getMonth()).toBe(4);
        expect(d?.getDate()).toBe(23);
        expect(d?.getHours()).toBe(0);
    });

    it.each(['2026-02-31', '2026-13-01', '26-01-01', '2026-1-1', '', 'not a date'])('rejects %j', key => {
        expect(parseLocalDateKey(key)).toBeNull();
    });
});

describe('daysBetweenKeys', () => {
    it('counts calendar days in both directions', () => {
        expect(daysBetweenKeys('2026-11-15', '2026-11-15')).toBe(0);
        expect(daysBetweenKeys('2026-11-15', '2026-11-16')).toBe(1);
        expect(daysBetweenKeys('2026-11-15', '2026-11-05')).toBe(-10);
        expect(daysBetweenKeys('2026-12-31', '2027-01-01')).toBe(1);
        expect(daysBetweenKeys('2028-02-28', '2028-03-01')).toBe(2); // leap year
    });

    it('returns null for invalid input', () => {
        expect(daysBetweenKeys('bad', '2026-11-15')).toBeNull();
    });
});
