import { describe, expect, it } from 'vitest';
import { dayPlanFromCards, dayPlanFromTasks } from '@/domain/planner/ics';
import type { TodayCard } from '@/domain/planner/today';
import type { PlannerTask } from '@/db/types';
import { generateICS, generateICSForPlans } from '@/utils/calendar';
const NOW = new Date(2026, 11, 9, 14, 20, 0);
const card = (over: Partial<TodayCard>): TodayCard => ({
    key: 'r:upsc:t1', kind: 'review', title: 'Preamble, basics', minutes: 15, subject: 'Polity', examId: 'upsc', topicId: 't1', taskId: null, locked: false, ...over,
});
const task = (over: Partial<PlannerTask>): PlannerTask => ({
    id: 'p1', title: 'Monsoon', minutes: 45, kind: 'custom', list: 'today', dateKey: '2026-12-10', status: 'pending', examId: null, topicId: null, subject: 'Geography',
    notes: '', order: 0, dependsOn: [], source: 'user', confidence: null, doneAt: null, createdAt: 0, updatedAt: 0, deletedAt: null, ...over,
});
describe('planner calendar export', () => {
    it('makes a valid calendar for today: one event per card, back to back from the next full hour', () => {
        const ics = generateICS(dayPlanFromCards('2026-12-09', [card({}), card({ key: 'n:upsc:t2', kind: 'new', title: 'Monsoon', minutes: 30 })]), NOW);
        const lines = ics.split('\r\n');
        expect(lines[0]).toBe('BEGIN:VCALENDAR');
        expect(lines.at(-1)).toBe('END:VCALENDAR');
        expect(lines.filter(l => l === 'BEGIN:VEVENT')).toHaveLength(2);
        expect(lines.filter(l => l === 'END:VEVENT')).toHaveLength(2);
        expect(ics).toContain('SUMMARY:Preamble\\, basics');
        expect(ics).toContain('DTSTART:20261209T093000Z'); // 15:00 IST
        expect(ics).toContain('DTEND:20261209T094500Z');
        expect(ics).toContain('DTSTART:20261209T094500Z');
        expect(lines.every(l => new TextEncoder().encode(l).length <= 75)).toBe(true);
        expect(new Set(lines.filter(l => l.startsWith('UID:'))).size).toBe(2);
    });
    it('week export holds each day once, other days start at 9:00, and skips done or backlog tasks', () => {
        const tasks = [task({}), task({ id: 'p2', dateKey: '2026-12-11', title: 'Rivers' }), task({ id: 'p3', status: 'done' }), task({ id: 'p4', list: 'backlog', dateKey: null })];
        const plans = [dayPlanFromCards('2026-12-09', [card({})]), dayPlanFromTasks('2026-12-10', tasks), dayPlanFromTasks('2026-12-11', tasks)];
        const ics = generateICSForPlans(plans, NOW);
        expect(ics.match(/BEGIN:VCALENDAR/g)).toHaveLength(1);
        expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
        expect(ics).toContain('DTSTART:20261210T033000Z'); // 09:00 IST
        expect(ics).toContain('SUMMARY:Rivers');
        expect(ics).not.toContain('Backlog');
    });
    it('an empty day has no events', () => {
        expect(generateICS(dayPlanFromCards('2026-12-09', []), NOW)).not.toContain('BEGIN:VEVENT');
    });
});
