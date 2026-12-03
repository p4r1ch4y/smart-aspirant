import { describe, expect, it } from 'vitest';
import { escapeIcsText, foldIcsLine, generateICS } from '@/utils/calendar';
import type { DayPlan, Task } from '@/types/tracker';
import { TaskStatus } from '@/types/tracker';

const task = (over: Partial<Task> = {}): Task => ({
    id: 'a1',
    title: 'Polity, Part 1; revise',
    description: 'Line one\nLine two',
    durationMinutes: 30,
    status: TaskStatus.PENDING,
    type: 'CORE',
    subject: 'Polity',
    topic: 'Preamble',
    ...over,
});

const plan = (date: string, tasks: Task[]): DayPlan => ({ id: date.slice(0, 10), date, tasks });

// Timezone is fixed to Asia/Kolkata in vitest.config.mts.
const NOW = new Date(2026, 5, 10, 14, 20, 0);

describe('escapeIcsText', () => {
    it('escapes backslash, semicolon, comma and newlines', () => {
        expect(escapeIcsText('a\\b;c,d\ne')).toBe('a\\\\b\\;c\\,d\\ne');
        expect(escapeIcsText('x\r\ny')).toBe('x\\ny');
    });
});

describe('foldIcsLine', () => {
    it('leaves short lines alone', () => {
        expect(foldIcsLine('SUMMARY:short')).toBe('SUMMARY:short');
    });

    it('folds long lines to at most 75 octets and unfolds back to the original', () => {
        const line = 'DESCRIPTION:' + 'word '.repeat(60);
        const folded = foldIcsLine(line);
        const parts = folded.split('\r\n');
        expect(parts.length).toBeGreaterThan(1);
        for (const p of parts) expect(new TextEncoder().encode(p).length).toBeLessThanOrEqual(75);
        expect(parts.slice(1).every(p => p.startsWith(' '))).toBe(true);
        expect(parts[0] + parts.slice(1).map(p => p.slice(1)).join('')).toBe(line);
    });

    it('does not split multi-byte characters', () => {
        const line = 'SUMMARY:' + 'अ'.repeat(60);
        const folded = foldIcsLine(line);
        for (const p of folded.split('\r\n')) expect(new TextEncoder().encode(p).length).toBeLessThanOrEqual(75);
        const back = folded.split('\r\n').map((p, i) => (i === 0 ? p : p.slice(1))).join('');
        expect(back).toBe(line);
    });
});

describe('generateICS', () => {
    it('uses the new PRODID, CRLF endings and escaped text', () => {
        const ics = generateICS(plan('2026-06-10', [task()]), NOW);
        expect(ics).toContain('PRODID:-//Smart Aspirant//Planner//EN');
        expect(ics).toContain('SUMMARY:Polity\\, Part 1\\; revise');
        expect(ics).toContain('\r\n');
        expect(ics.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75)).toBe(true);
    });

    it('gives each task a unique UID and the same task on another day a different one', () => {
        const a = generateICS(plan('2026-06-10', [task({ id: 'a' }), task({ id: 'b' })]), NOW);
        const uids = a.split('\r\n').filter(l => l.startsWith('UID:'));
        expect(new Set(uids).size).toBe(2);
        const b = generateICS(plan('2026-06-11', [task({ id: 'a' })]), NOW);
        expect(uids).not.toContain(b.split('\r\n').find(l => l.startsWith('UID:')));
    });

    it('starts today at the next full hour', () => {
        const ics = generateICS(plan('2026-06-10', [task()]), NOW);
        // 14:20 IST rounds up to 15:00 IST = 09:30 UTC.
        expect(ics).toContain('DTSTART:20260610T093000Z');
    });

    it('does not treat the same day and month in another year as today', () => {
        const ics = generateICS(plan('2025-06-10', [task()]), NOW);
        // 09:00 IST on 2025-06-10 = 03:30 UTC.
        expect(ics).toContain('DTSTART:20250610T033000Z');
    });

    it('skips skipped tasks and marks completed ones', () => {
        const ics = generateICS(
            plan('2026-06-11', [task({ id: 's', status: TaskStatus.SKIPPED }), task({ id: 'c', status: TaskStatus.COMPLETED })]),
            NOW,
        );
        expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
        expect(ics).toContain('SUMMARY:[DONE] ');
    });
});
