import Dexie, { type EntityTable } from 'dexie';
import type { ExamPack } from '@/domain/exam/schema';
import type {
    CourseAttendance, CourseRecord, Habit, PlannerDay, PlannerTask, SettingRecord, StudySession, Target, TopicProgress, TipProgress,
} from './types';

export type StoredPack = ExamPack & { updatedAt: number; deletedAt: number | null };

export class AspirantDB extends Dexie {
    targets!: EntityTable<Target, 'id'>;
    topicProgress!: EntityTable<TopicProgress, 'id'>;
    sessions!: EntityTable<StudySession, 'id'>;
    examPacks!: EntityTable<StoredPack, 'id'>;
    settings!: EntityTable<SettingRecord, 'key'>;
    tipProgress!: EntityTable<TipProgress, 'id'>;
    plannerTasks!: EntityTable<PlannerTask, 'id'>;
    plannerDays!: EntityTable<PlannerDay, 'id'>;
    habits!: EntityTable<Habit, 'id'>;
    courses!: EntityTable<CourseRecord, 'id'>;
    courseAttendance!: EntityTable<CourseAttendance, 'id'>;

    constructor(name = 'smart-aspirant') {
        super(name);
        this.version(1).stores({
            targets: 'id, examId, priority, deletedAt',
            topicProgress: 'id, examId, topicId, status, reviewOn, deletedAt',
            sessions: 'id, dateKey, examId, startedAt, deletedAt',
            examPacks: 'id, family, origin',
            settings: 'key',
        });
        // v2: per-technique progress for the Study Techniques screen. Declared as its own version
        // so existing browsers upgrade explicitly (Dexie 4 would otherwise patch it with a warning).
        this.version(2).stores({
            tipProgress: 'id',
        });
        // v3: planner tasks, per-day planner state, habits and courses (moved out of the localStorage blob).
        this.version(3).stores({
            plannerTasks: 'id, dateKey, list, status, examId, deletedAt',
            plannerDays: 'id',
            habits: 'id',
            courses: 'id',
        });
        // v4: course attendance, one row per course per day (id = courseId:dateKey), soft deleted.
        this.version(4).stores({
            courseAttendance: 'id, courseId, dateKey',
        });
    }
}

let instance: AspirantDB | null = null;

export function hasIndexedDb(): boolean {
    return typeof indexedDB !== 'undefined';
}

/** Lazily created singleton. Returns null where IndexedDB is unavailable (SSR). */
export function getDb(): AspirantDB | null {
    if (!hasIndexedDb()) return null;
    if (!instance) instance = new AspirantDB();
    return instance;
}

/** Like getDb but throws, for write paths. */
export function requireDb(): AspirantDB {
    const db = getDb();
    if (!db) throw new Error('Local storage is not available in this environment.');
    return db;
}

/** Test helper: closes and forgets the singleton so the next getDb() reopens. */
export function resetDbInstance(): void {
    instance?.close();
    instance = null;
}
