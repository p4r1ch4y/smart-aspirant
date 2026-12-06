import { describe, expect, it } from 'vitest';
import { buildActivity, heatmapRows, levelFor, subjectsOf, treeDays, type TopicLookup } from '@/domain/planner/activity';
import { monthGrid, statusByDay, summarize } from '@/domain/planner/attendance';
import type { CourseAttendance, PlannerDay, PlannerTask, StudySession } from '@/db/types';
const TODAY = '2026-12-09'; // a Wednesday
const lookup: TopicLookup = (exam, topic) =>
    exam === 'x' && topic === 't1' ? { name: 'Preamble', subject: 'Polity' } : exam === 'x' && topic === 't2' ? { name: 'Monsoon', subject: 'Geography' } : null;
const session = (over: Partial<StudySession>): StudySession => ({
    id: 's', dateKey: TODAY, startedAt: 0, minutes: 25, examId: null, subjectId: null, topicId: null, label: '', note: '', source: 'timer', updatedAt: 0, deletedAt: null, ...over,
});
const task = (over: Partial<PlannerTask>): PlannerTask => ({
    id: 't', title: 'Read editorial', minutes: 20, kind: 'custom', list: 'today', dateKey: TODAY, status: 'done', examId: null, topicId: null, subject: '', notes: '',
    order: 0, dependsOn: [], source: 'user', confidence: null, doneAt: new Date(2026, 11, 8, 10).getTime(), createdAt: 0, updatedAt: 0, deletedAt: null, ...over,
});
const day = (dateKey: string, doneKeys: string[]): PlannerDay => ({ id: dateKey, dateKey, energy: 'normal', dismissed: [], doneKeys, closedAt: null, reflection: '', updatedAt: 0, deletedAt: null });
describe('buildActivity', () => {
    it('counts focus sessions, finished tasks and finished cards, with subjects', () => {
        const items = buildActivity({
            sessions: [session({ id: 'a', examId: 'x', topicId: 't1', minutes: 40 }), session({ id: 'b', label: 'Mock test', minutes: 60, dateKey: '2026-12-07' })],
            tasks: [task({}), task({ id: 'p', status: 'pending', doneAt: null })],
            days: [day('2026-12-06', ['r:x:t2', 'x:bad'])],
            lookup,
        });
        expect(items.map(i => [i.dateKey, i.title, i.subject, i.minutes])).toEqual([
            [TODAY, 'Preamble', 'Polity', 40],
            ['2026-12-07', 'Mock test', 'General', 60],
            ['2026-12-08', 'Read editorial', 'General', 20],
            ['2026-12-06', 'Monsoon', 'Geography', 0],
        ]);
    });
    it('counts a finished topic task once when a focus session covered the same topic that day', () => {
        const items = buildActivity({
            sessions: [session({ examId: 'x', topicId: 't1', minutes: 30, dateKey: '2026-12-08' })],
            tasks: [task({ examId: 'x', topicId: 't1', title: 'Preamble', minutes: 30 })],
            days: [day('2026-12-08', ['n:x:t1'])],
            lookup,
        });
        expect(items).toHaveLength(1);
        expect(items[0].minutes).toBe(30);
    });
    it('ignores soft-deleted rows', () => {
        expect(buildActivity({ sessions: [session({ deletedAt: 5 })], tasks: [task({ deletedAt: 5 })], days: [{ ...day(TODAY, ['r:x:t1']), deletedAt: 5 }], lookup })).toEqual([]);
    });
});
describe('heatmap', () => {
    const items = buildActivity({
        sessions: [session({ minutes: 100 }), session({ id: 'c', dateKey: '2026-12-07', minutes: 10, examId: 'x', topicId: 't2' }), session({ id: 'd', dateKey: '2026-12-07', minutes: 20, examId: 'x', topicId: 't1' })],
        tasks: [], days: [], lookup,
    });
    it('levels follow minutes', () => {
        expect([levelFor(0, 0), levelFor(0, 1), levelFor(29, 2), levelFor(30, 1), levelFor(90, 1)]).toEqual([0, 1, 1, 2, 3]);
    });
    it('is 8 Monday-first weeks ending with this week, future days marked', () => {
        const rows = heatmapRows(items, TODAY, null);
        expect(rows).toHaveLength(8);
        expect(rows.every(r => r.length === 7)).toBe(true);
        expect(rows[7][0].dateKey).toBe('2026-12-07');
        expect(rows[7][2]).toMatchObject({ dateKey: TODAY, minutes: 100, level: 3, future: false });
        expect(rows[7][3].future).toBe(true);
        expect(rows[7][0]).toMatchObject({ minutes: 30, count: 2, level: 2 });
    });
    it('filters by subject', () => {
        const rows = heatmapRows(items, TODAY, 'Geography');
        expect(rows[7][0]).toMatchObject({ minutes: 10, count: 1, level: 1 });
        expect(rows[7][2].count).toBe(0);
        expect(subjectsOf(items)).toEqual(['General', 'Geography', 'Polity']);
    });
});
describe('treeDays', () => {
    const items = buildActivity({
        sessions: [
            session({ id: 'a', minutes: 10, label: 'Notes' }),
            session({ id: 'b', minutes: 50, examId: 'x', topicId: 't1' }),
            session({ id: 'c', minutes: 25, dateKey: '2026-12-01', examId: 'x', topicId: 't2' }),
            session({ id: 'd', minutes: 25, dateKey: '2026-12-20', examId: 'x', topicId: 't2' }),
        ],
        tasks: [], days: [], lookup,
    });
    it('lists days newest first, subjects under each day, biggest first', () => {
        const { days, total } = treeDays(items, TODAY, null);
        expect(total).toBe(2);
        expect(days.map(d => d.dateKey)).toEqual([TODAY, '2026-12-01']);
        expect(days[0]).toMatchObject({ minutes: 60, count: 2 });
        expect(days[0].groups.map(g => [g.subject, g.minutes])).toEqual([['Polity', 50], ['General', 10]]);
    });
    it('caps the day count and reports the total, and filters by subject', () => {
        expect(treeDays(items, TODAY, null, 1)).toMatchObject({ total: 2, days: [{ dateKey: TODAY }] });
        expect(treeDays(items, TODAY, 'Geography').days.map(d => d.dateKey)).toEqual(['2026-12-01']);
    });
});
describe('attendance calendar', () => {
    const row = (courseId: string, dateKey: string, status: 'attended' | 'missed', deletedAt: number | null = null): CourseAttendance => ({ id: `${courseId}:${dateKey}`, courseId, dateKey, status, updatedAt: 0, deletedAt });
    const rows = [row('c1', '2026-12-01', 'attended'), row('c1', '2026-12-02', 'attended'), row('c1', '2026-12-03', 'missed'), row('c1', '2026-12-04', 'missed', 9), row('c2', '2026-12-05', 'attended'), row('c1', '2026-11-30', 'attended')];
    it('keeps one course and skips removed marks', () => {
        const m = statusByDay(rows, 'c1');
        expect(m.size).toBe(4);
        expect(m.has('2026-12-04')).toBe(false);
        expect(summarize(m, 2026, 11)).toEqual({ attended: 2, missed: 1, marked: 3, percent: 67 });
        expect(summarize(new Map(), 2026, 11)).toEqual({ attended: 0, missed: 0, marked: 0, percent: null });
    });
    it('lays December 2026 out Monday first', () => {
        const grid = monthGrid(2026, 11, statusByDay(rows, 'c1'));
        expect(grid[0].map(c => c?.day ?? null)).toEqual([null, 1, 2, 3, 4, 5, 6]);
        expect(grid[0][1]?.status).toBe('attended');
        expect(grid.every(w => w.length === 7)).toBe(true);
        expect(grid.flat().filter(Boolean)).toHaveLength(31);
    });
});
