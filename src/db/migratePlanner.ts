import { sanitizeDependencies } from '@/domain/planner/tasks';
import { parseLocalDateKey, toLocalDateKey } from '@/utils/date';
import { requireDb } from './db';
import { getSetting, setSetting } from './repo';
import type { CourseRecord, Habit, PlannerList, PlannerTask, PlannerTaskStatus } from './types';

const FLAG = 'migration.plannerV2';
const LEGACY_KEY = 'gemini_adaptive_planner_v1';

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const validKey = (v: unknown): string | null => (typeof v === 'string' && parseLocalDateKey(v) ? v : null);

function mapStatus(v: unknown, inHistory: boolean): PlannerTaskStatus {
    if (v === 'COMPLETED') return 'done';
    if (inHistory) return 'skipped';
    return v === 'SKIPPED' ? 'skipped' : 'pending';
}

/** Maps one legacy task. Never rejects: bad fields fall back to defaults so the row is kept. */
function mapTask(raw: unknown, source: string, index: number, where: PlannerList, dateKey: string | null, inHistory: boolean, now: number): PlannerTask {
    const t: Rec = isRec(raw) ? raw : {};
    const minutes = typeof t.durationMinutes === 'number' && Number.isFinite(t.durationMinutes) ? Math.min(720, Math.max(1, Math.round(t.durationMinutes))) : 30;
    const conf = t.confidence;
    const done = t.status === 'COMPLETED';
    return {
        id: typeof t.id === 'string' && t.id ? t.id : `legacy-${source}-${index}`,
        title: str(t.title).trim().slice(0, 200) || 'Untitled task',
        minutes,
        kind: t.type === 'REVIEW' ? 'review' : 'custom',
        list: where,
        dateKey: where === 'backlog' ? null : dateKey,
        status: where === 'backlog' ? 'pending' : mapStatus(t.status, inHistory),
        examId: null,
        topicId: null,
        subject: str(t.subject).trim() || str(t.topic).trim(),
        notes: [str(t.description), str(t.notes)].filter(Boolean).join('\n'),
        order: 0,
        dependsOn: list(t.dependencies).filter((d): d is string => typeof d === 'string'),
        source: 'legacy',
        confidence: typeof conf === 'number' && Number.isInteger(conf) && conf >= 1 && conf <= 5 ? (conf as PlannerTask['confidence']) : null,
        doneAt: done ? now : null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
    };
}

function mapHabit(raw: unknown, index: number, now: number): Habit {
    const h: Rec = isRec(raw) ? raw : {};
    return {
        id: typeof h.id === 'string' && h.id ? h.id : `legacy-habit-${index}`,
        name: str(h.name).trim().slice(0, 60) || 'Habit',
        color: str(h.color, 'emerald') || 'emerald',
        history: [...new Set(list(h.history).map(validKey).filter((k): k is string => k !== null))].sort(),
        updatedAt: now,
        deletedAt: null,
    };
}

const IMPORTANCE = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
function mapCourse(raw: unknown, index: number, now: number): CourseRecord {
    const c: Rec = isRec(raw) ? raw : {};
    return {
        id: typeof c.id === 'string' && c.id ? c.id : `legacy-course-${index}`,
        name: str(c.name).trim().slice(0, 120) || 'Course',
        schedule: str(c.schedule),
        contextUrl: str(c.contextUrl),
        rawContext: str(c.rawContext),
        description: str(c.description),
        keyTopics: list(c.keyTopics).filter((k): k is string => typeof k === 'string'),
        relevanceToGoal: str(c.relevanceToGoal),
        importanceScore: IMPORTANCE.find(i => i === c.importanceScore) ?? null,
        updatedAt: now,
        deletedAt: null,
    };
}

export interface LegacyPlannerRows {
    tasks: PlannerTask[];
    habits: Habit[];
    courses: CourseRecord[];
}

/** Pure mapping of a parsed legacy blob to new rows. Exported for tests. */
export function mapLegacyPlanner(blob: unknown, todayKey: string = toLocalDateKey(), now: number = Date.now()): LegacyPlannerRows {
    const state: Rec = isRec(blob) ? blob : {};
    const byId = new Map<string, PlannerTask>();
    const put = (t: PlannerTask) => byId.set(t.id, t);
    // History first so the current plan and backlog win if a task id appears twice.
    list(state.history).forEach((day, d) => {
        const p: Rec = isRec(day) ? day : {};
        const key = validKey(p.date) ?? validKey(p.id);
        list(p.tasks).forEach((t, i) => put(mapTask(t, `h${d}`, i, 'today', key, true, now)));
    });
    const current: Rec | null = isRec(state.currentDayPlan) ? state.currentDayPlan : null;
    if (current) {
        const key = validKey(current.date) ?? validKey(current.id) ?? todayKey;
        list(current.tasks).forEach((t, i) => put(mapTask(t, 'cur', i, 'today', key, false, now)));
    }
    list(state.backlog).forEach((t, i) => put(mapTask(t, 'bl', i, 'backlog', null, false, now)));

    const ordered = sanitizeDependencies([...byId.values()]).map((t, i) => ({ ...t, order: i + 1 }));
    const profile: Rec = isRec(state.userProfile) ? state.userProfile : {};
    return {
        tasks: ordered,
        habits: list(profile.customHabits).map((h, i) => mapHabit(h, i, now)),
        courses: list(profile.courses).map((c, i) => mapCourse(c, i, now)),
    };
}

/** Writes rows whose ids are not stored yet, so a rerun never overwrites later edits. One transaction. */
export async function importLegacyPlannerRows(rows: LegacyPlannerRows): Promise<void> {
    const db = requireDb();
    await db.transaction('rw', db.plannerTasks, db.habits, db.courses, async () => {
        const [t, h, c] = await Promise.all([
            db.plannerTasks.bulkGet(rows.tasks.map(r => r.id)),
            db.habits.bulkGet(rows.habits.map(r => r.id)),
            db.courses.bulkGet(rows.courses.map(r => r.id)),
        ]);
        await db.plannerTasks.bulkPut(rows.tasks.filter((_, i) => !t[i]));
        await db.habits.bulkPut(rows.habits.filter((_, i) => !h[i]));
        await db.courses.bulkPut(rows.courses.filter((_, i) => !c[i]));
    });
}

/**
 * One-time copy of the legacy planner blob (tasks, history, backlog, habits, courses) into Dexie.
 * Read-only on localStorage: the blob is never deleted. Rows go in one transaction and the flag is set last,
 * so an interrupted run simply repeats. Never throws.
 */
export async function migratePlannerFromLegacy(): Promise<void> {
    try {
        if (typeof localStorage === 'undefined') return;
        if (await getSetting<boolean>(FLAG, false)) return;
        const raw = localStorage.getItem(LEGACY_KEY);
        if (raw) {
            let blob: unknown = null;
            try {
                blob = JSON.parse(raw);
            } catch {
                console.warn('Legacy planner data is not valid JSON; it was left untouched.');
            }
            await importLegacyPlannerRows(mapLegacyPlanner(blob));
        }
        await setSetting(FLAG, true);
    } catch (e) {
        console.error('Planner migration failed', e);
    }
}
