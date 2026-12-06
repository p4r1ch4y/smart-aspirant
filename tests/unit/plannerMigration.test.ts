import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDb } from '@/db/db';
import { importLegacyPlannerRows, mapLegacyPlanner, migratePlannerFromLegacy } from '@/db/migratePlanner';
import { listCourses, listHabits, listPlannerTasks } from '@/db/plannerRepo';
import { getSetting } from '@/db/repo';

const KEY = 'gemini_adaptive_planner_v1';
const FLAG = 'migration.plannerV2';

function stub(raw: string | null) {
    const store: Record<string, string> = raw === null ? {} : { [KEY]: raw };
    vi.stubGlobal('localStorage', {
        getItem: (k: string) => store[k] ?? null,
        setItem: (k: string, v: string) => { store[k] = v; },
        removeItem: (k: string) => { delete store[k]; },
    });
    return store;
}

const task = (id: string, p: Record<string, unknown> = {}) => ({
    id, title: `Task ${id}`, description: 'desc', durationMinutes: 45, status: 'PENDING', type: 'CORE', subject: 'Polity', topic: 'Federalism', ...p,
});
const blob = {
    view: 'DASHBOARD',
    userProfile: {
        name: 'A', mainGoal: 'x', availabilityHours: 2, experienceLevel: 'BEGINNER', xp: 0, streak: 0,
        courses: [{ id: 'c1', name: 'Cohort', schedule: 'Mon', keyTopics: ['a', 'b'], importanceScore: 'HIGH' }],
        customHabits: [{ id: 'h1', name: 'Walk', color: 'rose', history: ['2026-12-05', 'bad', '2026-12-05'] }],
    },
    roadmap: [],
    currentDayPlan: { id: '2026-12-06', date: '2026-12-06', tasks: [task('t1'), task('t2', { status: 'COMPLETED', confidence: 5 })] },
    history: [{ id: '2026-12-05', date: '2026-12-05', tasks: [task('h1', { status: 'COMPLETED' }), task('h2')] }],
    backlog: [task('b1', { status: 'SKIPPED' })],
    activeTaskId: null,
};

beforeEach(async () => {
    vi.unstubAllGlobals();
    const db = getDb()!;
    await Promise.all(db.tables.map(t => t.clear()));
});

describe('migratePlannerFromLegacy', () => {
    it('maps a full blob and keeps the legacy key', async () => {
        const raw = JSON.stringify(blob);
        const store = stub(raw);
        await migratePlannerFromLegacy();
        const byId = new Map((await listPlannerTasks()).map(t => [t.id, t]));
        expect(byId.size).toBe(5);
        expect(byId.get('t1')).toMatchObject({ list: 'today', dateKey: '2026-12-06', status: 'pending', source: 'legacy', minutes: 45, subject: 'Polity', kind: 'custom' });
        expect(byId.get('t2')).toMatchObject({ status: 'done', confidence: 5 });
        expect(byId.get('h1')).toMatchObject({ dateKey: '2026-12-05', status: 'done' });
        expect(byId.get('h2')).toMatchObject({ dateKey: '2026-12-05', status: 'skipped' });
        expect(byId.get('b1')).toMatchObject({ list: 'backlog', dateKey: null, status: 'pending' });
        expect((await listHabits())[0]).toMatchObject({ id: 'h1', name: 'Walk', color: 'rose', history: ['2026-12-05'] });
        expect((await listCourses())[0]).toMatchObject({ id: 'c1', name: 'Cohort', keyTopics: ['a', 'b'], importanceScore: 'HIGH' });
        expect(await getSetting(FLAG, false)).toBe(true);
        expect(store[KEY]).toBe(raw);
    });

    it('is idempotent and does not overwrite later edits when run again', async () => {
        stub(JSON.stringify(blob));
        await migratePlannerFromLegacy();
        const db = getDb()!;
        await db.plannerTasks.update('t1', { title: 'Edited' });
        await db.settings.delete(FLAG);
        await migratePlannerFromLegacy();
        expect(await db.plannerTasks.count()).toBe(5);
        expect((await db.plannerTasks.get('t1'))?.title).toBe('Edited');
        expect(await db.habits.count()).toBe(1);
    });

    it('skips entirely once the flag is set', async () => {
        stub(JSON.stringify(blob));
        await migratePlannerFromLegacy();
        await getDb()!.plannerTasks.clear();
        await migratePlannerFromLegacy();
        expect(await getDb()!.plannerTasks.count()).toBe(0);
    });

    it('an interrupted run (rows written, no flag) repeats cleanly', async () => {
        stub(JSON.stringify(blob));
        await importLegacyPlannerRows(mapLegacyPlanner(blob));
        expect(await getSetting(FLAG, false)).toBe(false);
        await migratePlannerFromLegacy();
        expect(await getDb()!.plannerTasks.count()).toBe(5);
        expect(await getSetting(FLAG, false)).toBe(true);
    });

    it('a corrupt blob imports nothing, keeps the key and does not throw', async () => {
        const store = stub('{not json');
        await migratePlannerFromLegacy();
        expect(await getDb()!.plannerTasks.count()).toBe(0);
        expect(store[KEY]).toBe('{not json');
        expect(await getSetting(FLAG, false)).toBe(true);
    });

    it('an empty store sets the flag and writes nothing', async () => {
        stub(null);
        await migratePlannerFromLegacy();
        expect(await getDb()!.plannerTasks.count()).toBe(0);
        expect(await getSetting(FLAG, false)).toBe(true);
    });

    it('keeps rows that fail validation with defaults instead of dropping them', async () => {
        stub(JSON.stringify({ backlog: [{ id: 'weird', durationMinutes: 'lots', status: 42 }, 'junk', { title: '' }] }));
        await migratePlannerFromLegacy();
        const rows = await listPlannerTasks();
        expect(rows).toHaveLength(3);
        expect(rows.find(r => r.id === 'weird')).toMatchObject({ title: 'Untitled task', minutes: 30, list: 'backlog', status: 'pending' });
    });

    it('breaks cyclic and dangling dependencies from the old Task shape', async () => {
        stub(JSON.stringify({ backlog: [task('a', { dependencies: ['b', 'gone', 'a'] }), task('b', { dependencies: ['a'] })] }));
        await migratePlannerFromLegacy();
        const byId = new Map((await listPlannerTasks()).map(t => [t.id, t]));
        expect(byId.get('a')?.dependsOn).toEqual(['b']);
        expect(byId.get('b')?.dependsOn).toEqual([]);
    });
});
