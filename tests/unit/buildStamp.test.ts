import { describe, expect, it } from 'vitest';
import { buildStamp } from '@/utils/buildStamp';

describe('buildStamp', () => {
    it('matches the old hand-written format 0.DDMMYY.HHMM in Indian time', () => {
        // 30 Dec 2025 18:30 IST is 13:00 UTC: the stamp that used to be typed in by hand.
        expect(buildStamp(new Date('2025-12-30T13:00:00Z'))).toBe('0.301225.1830');
    });

    it('uses 00 for midnight and rolls the date in IST', () => {
        // 18:30 UTC is 00:00 the next day in IST.
        expect(buildStamp(new Date('2026-12-02T18:30:00Z'))).toBe('0.031226.0000');
    });

    it('accepts another time zone', () => {
        expect(buildStamp(new Date('2026-12-03T05:07:00Z'), 'UTC')).toBe('0.031226.0507');
    });
});
