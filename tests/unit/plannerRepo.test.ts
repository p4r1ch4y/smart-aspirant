import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { getDb } from '@/db/db';
import {
    addCourse, addHabit, addPlannerTask, completeDerived, completePlannerTask, deleteCourse, deleteHabit, deletePlannerTask,
    dismissDerived, endDay, getPlannerDay, listCourses, listHabits, listPlannerTasks, moveTask, restorePlannerTask,
    rollForward, setDayEnergy, setHabitDay, skipTask, updatePlannerTask,
} from '@/db/plannerRepo';
import { buildToday } from '@/domain/planner/today';
import { clearLocalDb, exportLocalDbBackup, importLocalDbBackup, listSessions, listTopicProgress } from '@/db/repo';

beforeEach(async () => {
    const db = getDb()!;
    await Promise.all(db.tables.map(t => t.clear()));
});

describe('planner tasks', () => {
    it('adds with defaults and orders by insertion', async () => {
        const a = await addPlannerTask({ title: ' Read chapter 3 ', dateKey: '2026-12-06' });
        const b = await addPlannerTask({ title: 'Watch lecture', list: 'backlog' });
        expect(a).toMatchObject({ title: 'Read chapter 3', minutes: 30, kind: 'custom', list: 'today', status: 'pending', source: 'user' });
        expect(b).toMatchObject({ list: 'backlog', dateKey: null });
        expect((await listPlannerTasks()).map(t => t.id)).toEqual([a.id, b.id]);
    });

    it('rejects empty titles, bad minutes and bad dates', async () => {
        await expect(addPlannerTask({ title: '  ' })).rejects.toThrow(/title/i);
        await expect(addPlannerTask({ title: 'x', minutes: 0 })).rejects.toThrow(/minutes/i);
        await expect(addPlannerTask({ title: 'x', dateKey: '2026-02-31' })).rejects.toThrow(/date/i);
    });

    it('edits, moves to backlog and back to today', async () => {
        const t = await addPlannerTask({ title: 'A', dateKey: '2026-12-06' });
        expect((await updatePlannerTask(t.id, { title: 'B', minutes: 45 }))).toMatchObject({ title: 'B', minutes: 45 });
        expect(await moveTask(t.id, 'backlog')).toMatchObject({ list: 'backlog', dateKey: null });
        expect(await moveTask(t.id, 'today', '2026-12-07')).toMatchObject({ list: 'today', dateKey: '2026-12-07' });
    });

    it('skips and soft-deletes; deleted rows are hidden and can be restored', async () => {
        const t = await addPlannerTask({ title: 'A' });
        expect((await skipTask(t.id)).status).toBe('skipped');
        await deletePlannerTask(t.id);
        expect(await listPlannerTasks()).toEqual([]);
        expect(await getDb()!.plannerTasks.count()).toBe(1);
        await restorePlannerTask(t.id);
        expect(await listPlannerTasks()).toHaveLength(1);
    });

    it('completing a custom task leaves topic progress and sessions alone', async () => {
        const t = await addPlannerTask({ title: 'Book chapter' });
        const done = await completePlannerTask(t.id);
        expect(done.status).toBe('done');
        expect(done.doneAt).not.toBeNull();
        expect(await getDb()!.topicProgress.count()).toBe(0);
        expect(await listSessions({ fromKey: '2000-01-01', toKey: '2100-01-01' })).toEqual([]);
    });

    it('completing a topic task sets reviewOn from the confidence', async () => {
        const t = await addPlannerTask({ title: 'Federalism', examId: 'upsc-cse', topicId: 'federalism' });
        expect(t.kind).toBe('topic');
        await completePlannerTask(t.id, 5, '2026-12-06');
        const [p] = await listTopicProgress('upsc-cse');
        expect(p).toMatchObject({ topicId: 'federalism', status: 'done', confidence: 5, reviewOn: '2026-12-20' });
    });

    it('rejects completing a task whose dependency is unfinished', async () => {
        const a = await addPlannerTask({ title: 'A' });
        const b = await addPlannerTask({ title: 'B', dependsOn: [a.id] });
        await expect(completePlannerTask(b.id)).rejects.toThrow(/waits for/i);
        await completePlannerTask(a.id);
        expect((await completePlannerTask(b.id)).status).toBe('done');
    });

    it('drops unknown dependency ids on add', async () => {
        const t = await addPlannerTask({ title: 'B', dependsOn: ['nope'] });
        expect(t.dependsOn).toEqual([]);
    });

    it('does not let a task depend on itself via update', async () => {
        const t = await addPlannerTask({ title: 'A' });
        expect((await updatePlannerTask(t.id, { dependsOn: [t.id] })).dependsOn).toEqual([]);
    });
});

describe('planner days', () => {
    it('stores energy, dismissed and done keys per day', async () => {
        expect(await getPlannerDay('2026-12-06')).toBeNull();
        await setDayEnergy('2026-12-06', 'low');
        await dismissDerived('n:upsc-cse:polity', '2026-12-06');
        await dismissDerived('n:upsc-cse:polity', '2026-12-06');
        const day = await getPlannerDay('2026-12-06');
        expect(day).toMatchObject({ energy: 'low', dismissed: ['n:upsc-cse:polity'], closedAt: null });
    });

    it('rejects malformed derived keys', async () => {
        await expect(dismissDerived('bogus', '2026-12-06')).rejects.toThrow(/card/i);
    });

    it('completeDerived updates progress with the review interval and records the key', async () => {
        await completeDerived('r:upsc-cse:federalism', 3, '2026-12-06');
        const [p] = await listTopicProgress('upsc-cse');
        expect(p).toMatchObject({ status: 'done', confidence: 3, reviewOn: '2026-12-09' });
        expect((await getPlannerDay('2026-12-06'))?.doneKeys).toEqual(['r:upsc-cse:federalism']);
    });

    it('rollForward moves earlier pending Today tasks to today and leaves the rest', async () => {
        const old = await addPlannerTask({ title: 'old', dateKey: '2026-12-04' });
        const fut = await addPlannerTask({ title: 'future', dateKey: '2026-12-09' });
        const back = await addPlannerTask({ title: 'later', list: 'backlog' });
        const done = await addPlannerTask({ title: 'done', dateKey: '2026-12-04' });
        await completePlannerTask(done.id);
        expect(await rollForward('2026-12-06')).toBe(1);
        expect(await rollForward('2026-12-06')).toBe(0);
        const byId = new Map((await listPlannerTasks()).map(t => [t.id, t]));
        expect(byId.get(old.id)?.dateKey).toBe('2026-12-06');
        expect(byId.get(fut.id)?.dateKey).toBe('2026-12-09');
        expect(byId.get(back.id)?.dateKey).toBeNull();
        expect(byId.get(done.id)?.dateKey).toBe('2026-12-04');
    });

    it('endDay closes the day and rolls unfinished tasks to tomorrow without marking them', async () => {
        const open = await addPlannerTask({ title: 'open', dateKey: '2026-12-06' });
        const finished = await addPlannerTask({ title: 'finished', dateKey: '2026-12-06' });
        await completePlannerTask(finished.id);
        expect(await endDay('2026-12-06', ' tired ')).toEqual({ rolled: 1 });
        const byId = new Map((await listPlannerTasks()).map(t => [t.id, t]));
        expect(byId.get(open.id)).toMatchObject({ dateKey: '2026-12-07', status: 'pending', list: 'today' });
        expect(byId.get(finished.id)?.dateKey).toBe('2026-12-06');
        expect(await getPlannerDay('2026-12-06')).toMatchObject({ reflection: 'tired' });
        expect((await getPlannerDay('2026-12-06'))?.closedAt).not.toBeNull();
    });
});

describe('P0 End Day', () => {
    it('after endDay the next day builds a fresh list from stored tasks, with no AI and no day row', async () => {
        await addPlannerTask({ title: 'open', dateKey: '2026-12-06' });
        await dismissDerived('n:x:t1', '2026-12-06');
        await endDay('2026-12-06');
        const tomorrow = await getPlannerDay('2026-12-07');
        expect(tomorrow).toBeNull();
        const r = buildToday({
            todayKey: '2026-12-07', examId: null, flat: [], progress: new Map(), tasks: await listPlannerTasks(),
            day: tomorrow, dailyMinutes: 120, daysSinceLastActive: 0, energy: 'normal',
        });
        expect(r.cards.map(c => c.title)).toEqual(['open']);
        expect(r.nextCard?.title).toBe('open');
    });
});

describe('habits and courses', () => {
    it('toggles habit days and soft-deletes', async () => {
        const h = await addHabit({ name: 'Walk' });
        await setHabitDay(h.id, '2026-12-06', true);
        await setHabitDay(h.id, '2026-12-05', true);
        await setHabitDay(h.id, '2026-12-05', false);
        expect((await listHabits())[0].history).toEqual(['2026-12-06']);
        await deleteHabit(h.id);
        expect(await listHabits()).toEqual([]);
    });

    it('adds and removes courses', async () => {
        const c = await addCourse({ name: 'Polity cohort', schedule: 'Mon, Wed' });
        expect((await listCourses())[0]).toMatchObject({ name: 'Polity cohort', schedule: 'Mon, Wed', keyTopics: [] });
        await deleteCourse(c.id);
        expect(await listCourses()).toEqual([]);
    });
});

describe('backup coverage', () => {
    it('round trips the planner tables', async () => {
        const t = await addPlannerTask({ title: 'A', dateKey: '2026-12-06' });
        await setDayEnergy('2026-12-06', 'low');
        const h = await addHabit({ name: 'Walk' });
        const c = await addCourse({ name: 'Course' });
        const backup = JSON.parse(JSON.stringify(await exportLocalDbBackup()));
        await clearLocalDb();
        expect(await listPlannerTasks()).toEqual([]);
        await importLocalDbBackup(backup);
        expect((await listPlannerTasks())[0].id).toBe(t.id);
        expect((await getPlannerDay('2026-12-06'))?.energy).toBe('low');
        expect((await listHabits())[0].id).toBe(h.id);
        expect((await listCourses())[0].id).toBe(c.id);
    });

    it('an old backup without the planner tables still imports (and clears them)', async () => {
        await addPlannerTask({ title: 'A' });
        const { plannerTasks, plannerDays, habits, courses, ...old } = await exportLocalDbBackup();
        void plannerTasks; void plannerDays; void habits; void courses;
        await importLocalDbBackup(old);
        expect(await listPlannerTasks()).toEqual([]);
    });

    it('rejects a backup whose planner table is not an array', async () => {
        const b = { ...(await exportLocalDbBackup()), plannerTasks: 'nope' as unknown as [] };
        await expect(importLocalDbBackup(b)).rejects.toThrow(/invalid backup/i);
    });
});
