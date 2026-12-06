import { addDaysToKey } from '@/domain/exam/revision';
import { isLocked } from '@/domain/planner/tasks';
import { parseLocalDateKey, toLocalDateKey } from '@/utils/date';
import { newId } from '@/utils/id';
import { requireDb } from './db';
import { markTopicReviewed } from './repo';
import type {
    CourseAttendance, CourseRecord, Habit, PlannerDay, PlannerList, PlannerTask, PlannerTaskKind, PlannerTaskSource,
} from './types';

type Conf = 1 | 2 | 3 | 4 | 5;
const MAX_TITLE = 200;
const MAX_MINUTES = 12 * 60;

function checkDate(value: string | null | undefined): void {
    if (value != null && !parseLocalDateKey(value)) throw new Error('Date must be valid (YYYY-MM-DD).');
}
function checkConfidence(value: number | null | undefined): void {
    if (value != null && ![1, 2, 3, 4, 5].includes(value)) throw new Error('Confidence must be 1 to 5.');
}

// ---------- Tasks ----------

export async function listPlannerTasks(): Promise<PlannerTask[]> {
    const rows = await requireDb().plannerTasks.filter(t => t.deletedAt === null).toArray();
    return rows.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
}

export interface AddPlannerTaskInput {
    title: string;
    minutes?: number;
    kind?: PlannerTaskKind;
    list?: PlannerList;
    dateKey?: string | null;
    examId?: string | null;
    topicId?: string | null;
    subject?: string;
    notes?: string;
    dependsOn?: string[];
    source?: PlannerTaskSource;
}

export async function addPlannerTask(input: AddPlannerTaskInput): Promise<PlannerTask> {
    const title = input.title?.trim();
    if (!title) throw new Error('Give the task a title.');
    if (title.length > MAX_TITLE) throw new Error(`Title can be at most ${MAX_TITLE} characters.`);
    const minutes = input.minutes ?? 30;
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > MAX_MINUTES) throw new Error('Minutes must be between 1 and 720.');
    checkDate(input.dateKey);
    const list = input.list ?? 'today';
    const db = requireDb();
    return db.transaction('rw', db.plannerTasks, async () => {
        const all = await db.plannerTasks.filter(t => t.deletedAt === null).toArray();
        const now = Date.now();
        const known = new Set(all.map(t => t.id));
        const task: PlannerTask = {
            id: newId(),
            title,
            minutes: Math.round(minutes),
            kind: input.kind ?? (input.topicId ? 'topic' : 'custom'),
            list,
            dateKey: input.dateKey !== undefined ? input.dateKey : list === 'today' ? toLocalDateKey() : null,
            status: 'pending',
            examId: input.examId ?? null,
            topicId: input.topicId ?? null,
            subject: input.subject?.trim() ?? '',
            notes: input.notes?.trim() ?? '',
            order: all.reduce((m, t) => Math.max(m, t.order), 0) + 1,
            dependsOn: (input.dependsOn ?? []).filter(d => known.has(d)),
            source: input.source ?? 'user',
            confidence: null,
            doneAt: null,
            createdAt: now,
            updatedAt: now,
            deletedAt: null,
        };
        await db.plannerTasks.put(task);
        return task;
    });
}

export type PlannerTaskPatch = Partial<Pick<
    PlannerTask, 'title' | 'minutes' | 'dateKey' | 'subject' | 'notes' | 'order' | 'dependsOn' | 'examId' | 'topicId' | 'kind'
>>;

async function mutate(id: string, change: (cur: PlannerTask) => Partial<PlannerTask>): Promise<PlannerTask> {
    const db = requireDb();
    return db.transaction('rw', db.plannerTasks, async () => {
        const cur = await db.plannerTasks.get(id);
        if (!cur || cur.deletedAt !== null) throw new Error('That task no longer exists.');
        const next: PlannerTask = { ...cur, ...change(cur), updatedAt: Date.now() };
        await db.plannerTasks.put(next);
        return next;
    });
}

export async function updatePlannerTask(id: string, patch: PlannerTaskPatch): Promise<PlannerTask> {
    if (patch.title !== undefined && (!patch.title.trim() || patch.title.length > MAX_TITLE)) throw new Error('Give the task a title.');
    if (patch.minutes !== undefined && !(patch.minutes >= 1 && patch.minutes <= MAX_MINUTES)) throw new Error('Minutes must be between 1 and 720.');
    checkDate(patch.dateKey);
    return mutate(id, () => ({
        ...patch,
        ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
        ...(patch.minutes !== undefined ? { minutes: Math.round(patch.minutes) } : {}),
        ...(patch.dependsOn !== undefined ? { dependsOn: patch.dependsOn.filter(d => d !== id) } : {}),
    }));
}

/** Moves a task between Today and Backlog. Today needs a day (default today); Backlog clears it. */
export async function moveTask(id: string, to: PlannerList, dateKey: string = toLocalDateKey()): Promise<PlannerTask> {
    checkDate(dateKey);
    return mutate(id, () => (to === 'today' ? { list: 'today', dateKey, status: 'pending', doneAt: null } : { list: 'backlog', dateKey: null }));
}

/**
 * Marks a task done. Rejects while a dependency is unfinished. A task linked to a syllabus topic also
 * updates topic progress, so the review date follows the confidence (study sessions are untouched).
 */
export async function completePlannerTask(id: string, confidence?: Conf | null, todayKey: string = toLocalDateKey()): Promise<PlannerTask> {
    checkConfidence(confidence);
    const db = requireDb();
    const all = await db.plannerTasks.filter(t => t.deletedAt === null).toArray();
    const cur = all.find(t => t.id === id);
    if (!cur) throw new Error('That task no longer exists.');
    if (isLocked(cur, all)) throw new Error('Finish the tasks it waits for first.');
    const done = await mutate(id, c => ({
        status: 'done',
        doneAt: Date.now(),
        confidence: confidence !== undefined ? confidence : c.confidence,
    }));
    if (done.examId && done.topicId && done.kind !== 'custom') {
        await markTopicReviewed(done.examId, done.topicId, todayKey, confidence);
    }
    return done;
}

export async function skipTask(id: string): Promise<PlannerTask> {
    return mutate(id, () => ({ status: 'skipped', doneAt: null }));
}

/** Soft delete. restorePlannerTask undoes it. */
export async function deletePlannerTask(id: string): Promise<void> {
    await mutate(id, () => ({ deletedAt: Date.now() }));
}

export async function restorePlannerTask(id: string): Promise<void> {
    const db = requireDb();
    await db.transaction('rw', db.plannerTasks, async () => {
        const cur = await db.plannerTasks.get(id);
        if (cur) await db.plannerTasks.put({ ...cur, deletedAt: null, updatedAt: Date.now() });
    });
}

// ---------- Days ----------

function blankDay(dateKey: string): PlannerDay {
    return { id: dateKey, dateKey, energy: 'normal', dismissed: [], doneKeys: [], closedAt: null, reflection: '', updatedAt: 0, deletedAt: null };
}

export async function getPlannerDay(dateKey: string): Promise<PlannerDay | null> {
    const row = await requireDb().plannerDays.get(dateKey);
    return row && row.deletedAt === null ? row : null;
}

async function mutateDay(dateKey: string, change: (cur: PlannerDay) => Partial<PlannerDay>): Promise<PlannerDay> {
    checkDate(dateKey);
    const db = requireDb();
    return db.transaction('rw', db.plannerDays, async () => {
        const cur = (await db.plannerDays.get(dateKey)) ?? blankDay(dateKey);
        const next: PlannerDay = { ...cur, ...change(cur), deletedAt: null, updatedAt: Date.now() };
        await db.plannerDays.put(next);
        return next;
    });
}

const DERIVED_KEY = /^[rn]:[^:]+:.+$/;
function checkDerivedKey(key: string): void {
    if (!DERIVED_KEY.test(key)) throw new Error('Unknown card.');
}
const withKey = (list: string[], key: string) => (list.includes(key) ? list : [...list, key]);

export async function setDayEnergy(dateKey: string, energy: 'low' | 'normal'): Promise<PlannerDay> {
    return mutateDay(dateKey, () => ({ energy }));
}

/** Skip a derived card for today. */
export async function dismissDerived(key: string, dateKey: string = toLocalDateKey()): Promise<PlannerDay> {
    checkDerivedKey(key);
    return mutateDay(dateKey, d => ({ dismissed: withKey(d.dismissed, key) }));
}

/** Completes a derived card: updates topic progress, then hides the card for the day. */
export async function completeDerived(key: string, confidence: Conf | null, dateKey: string = toLocalDateKey()): Promise<PlannerDay> {
    checkDerivedKey(key);
    checkConfidence(confidence);
    const [, examId, ...rest] = key.split(':');
    await markTopicReviewed(examId, rest.join(':'), dateKey, confidence);
    return mutateDay(dateKey, d => ({ doneKeys: withKey(d.doneKeys, key) }));
}

/** Pending Today tasks planned for an earlier day move to todayKey. Returns how many moved. */
export async function rollForward(todayKey: string = toLocalDateKey()): Promise<number> {
    checkDate(todayKey);
    const db = requireDb();
    return db.transaction('rw', db.plannerTasks, async () => {
        const stale = await db.plannerTasks
            .filter(t => t.deletedAt === null && t.list === 'today' && t.status === 'pending' && t.dateKey !== null && t.dateKey < todayKey)
            .toArray();
        const now = Date.now();
        if (stale.length) await db.plannerTasks.bulkPut(stale.map(t => ({ ...t, dateKey: todayKey, updatedAt: now })));
        return stale.length;
    });
}

/**
 * Ends the day. Unfinished Today tasks roll to tomorrow without any "overdue" mark and the day is closed.
 * The next day's list is built fresh by the Today builder, with no AI call and no stored plan.
 */
export async function endDay(todayKey: string = toLocalDateKey(), reflection = ''): Promise<{ rolled: number }> {
    checkDate(todayKey);
    const tomorrow = addDaysToKey(todayKey, 1);
    const db = requireDb();
    const rolled = await db.transaction('rw', db.plannerTasks, db.plannerDays, async () => {
        const open = await db.plannerTasks
            .filter(t => t.deletedAt === null && t.list === 'today' && t.status === 'pending' && t.dateKey !== null && t.dateKey <= todayKey)
            .toArray();
        const now = Date.now();
        if (open.length) await db.plannerTasks.bulkPut(open.map(t => ({ ...t, dateKey: tomorrow, updatedAt: now })));
        const cur = (await db.plannerDays.get(todayKey)) ?? blankDay(todayKey);
        await db.plannerDays.put({ ...cur, closedAt: now, reflection: reflection.trim().slice(0, 1000), deletedAt: null, updatedAt: now });
        return open.length;
    });
    return { rolled };
}

// ---------- Habits ----------

export async function listHabits(): Promise<Habit[]> {
    return (await requireDb().habits.filter(h => h.deletedAt === null).toArray()).sort((a, b) => a.name.localeCompare(b.name));
}

export async function addHabit(input: { name: string; color?: string }): Promise<Habit> {
    const name = input.name?.trim();
    if (!name || name.length > 60) throw new Error('Give the habit a short name.');
    const habit: Habit = { id: newId(), name, color: input.color ?? 'emerald', history: [], updatedAt: Date.now(), deletedAt: null };
    await requireDb().habits.put(habit);
    return habit;
}

export async function setHabitDay(id: string, dateKey: string, done: boolean): Promise<Habit> {
    checkDate(dateKey);
    const db = requireDb();
    return db.transaction('rw', db.habits, async () => {
        const cur = await db.habits.get(id);
        if (!cur || cur.deletedAt !== null) throw new Error('That habit no longer exists.');
        const set = new Set(cur.history);
        if (done) set.add(dateKey);
        else set.delete(dateKey);
        const next: Habit = { ...cur, history: [...set].sort(), updatedAt: Date.now() };
        await db.habits.put(next);
        return next;
    });
}

export async function deleteHabit(id: string): Promise<void> {
    const db = requireDb();
    await db.transaction('rw', db.habits, async () => {
        const cur = await db.habits.get(id);
        if (cur) await db.habits.put({ ...cur, deletedAt: Date.now(), updatedAt: Date.now() });
    });
}

// ---------- Courses ----------

export async function listCourses(): Promise<CourseRecord[]> {
    return (await requireDb().courses.filter(c => c.deletedAt === null).toArray()).sort((a, b) => a.name.localeCompare(b.name));
}

export type CourseInput = Partial<Omit<CourseRecord, 'id' | 'updatedAt' | 'deletedAt'>> & { name: string };

export async function addCourse(input: CourseInput): Promise<CourseRecord> {
    const name = input.name?.trim();
    if (!name || name.length > 120) throw new Error('Give the course a name.');
    const course: CourseRecord = {
        id: newId(), schedule: '', contextUrl: '', rawContext: '', description: '', keyTopics: [], relevanceToGoal: '',
        importanceScore: null, ...input, name, updatedAt: Date.now(), deletedAt: null,
    };
    await requireDb().courses.put(course);
    return course;
}

export async function updateCourse(id: string, patch: Partial<Omit<CourseRecord, 'id' | 'updatedAt' | 'deletedAt'>>): Promise<CourseRecord> {
    const db = requireDb();
    return db.transaction('rw', db.courses, async () => {
        const cur = await db.courses.get(id);
        if (!cur || cur.deletedAt !== null) throw new Error('That course no longer exists.');
        const next: CourseRecord = { ...cur, ...patch, updatedAt: Date.now() };
        if (!next.name.trim()) throw new Error('Give the course a name.');
        await db.courses.put(next);
        return next;
    });
}

export async function deleteCourse(id: string): Promise<void> {
    const db = requireDb();
    await db.transaction('rw', db.courses, async () => {
        const cur = await db.courses.get(id);
        if (cur) await db.courses.put({ ...cur, deletedAt: Date.now(), updatedAt: Date.now() });
    });
}

// ---------- Course attendance ----------

/** All live attendance rows, for courses that still exist. */
export async function listAttendance(): Promise<CourseAttendance[]> {
    const db = requireDb();
    const live = new Set((await db.courses.filter(c => c.deletedAt === null).toArray()).map(c => c.id));
    const rows = await db.courseAttendance.filter(a => a.deletedAt === null && live.has(a.courseId)).toArray();
    return rows.sort((a, b) => a.dateKey.localeCompare(b.dateKey));
}

/**
 * Marks one course attended or missed for a day. One mark per course per day: the row id is
 * `courseId:dateKey`, and a second mark on a day that already has one is refused (undo it first).
 */
export async function markAttendance(courseId: string, dateKey: string, status: 'attended' | 'missed'): Promise<CourseAttendance> {
    checkDate(dateKey);
    if (status !== 'attended' && status !== 'missed') throw new Error('Choose attended or missed.');
    const db = requireDb();
    return db.transaction('rw', db.courses, db.courseAttendance, async () => {
        const course = await db.courses.get(courseId);
        if (!course || course.deletedAt !== null) throw new Error('That course no longer exists.');
        const id = `${courseId}:${dateKey}`;
        const cur = await db.courseAttendance.get(id);
        if (cur && cur.deletedAt === null) throw new Error('Already marked for this day. Undo it to change it.');
        const row: CourseAttendance = { id, courseId, dateKey, status, updatedAt: Date.now(), deletedAt: null };
        await db.courseAttendance.put(row);
        return row;
    });
}

/** Undo a mark (soft delete), so the day can be marked again. */
export async function clearAttendance(courseId: string, dateKey: string): Promise<void> {
    const db = requireDb();
    await db.transaction('rw', db.courseAttendance, async () => {
        const cur = await db.courseAttendance.get(`${courseId}:${dateKey}`);
        if (cur && cur.deletedAt === null) await db.courseAttendance.put({ ...cur, deletedAt: Date.now(), updatedAt: Date.now() });
    });
}

/** Live planner day rows from `fromKey` on (for activity history). */
export async function listPlannerDaysFrom(fromKey: string): Promise<PlannerDay[]> {
    const rows = await requireDb().plannerDays.filter(d => d.deletedAt === null && d.dateKey >= fromKey).toArray();
    return rows.sort((a, b) => a.dateKey.localeCompare(b.dateKey));
}
