import Dexie, { type EntityTable } from 'dexie';
import type { ExamPack } from '@/domain/exam/schema';
import type { SettingRecord, StudySession, Target, TopicProgress } from './types';

export type StoredPack = ExamPack & { updatedAt: number; deletedAt: number | null };

export class AspirantDB extends Dexie {
    targets!: EntityTable<Target, 'id'>;
    topicProgress!: EntityTable<TopicProgress, 'id'>;
    sessions!: EntityTable<StudySession, 'id'>;
    examPacks!: EntityTable<StoredPack, 'id'>;
    settings!: EntityTable<SettingRecord, 'key'>;

    constructor(name = 'smart-aspirant') {
        super(name);
        this.version(1).stores({
            targets: 'id, examId, priority, deletedAt',
            topicProgress: 'id, examId, topicId, status, reviewOn, deletedAt',
            sessions: 'id, dateKey, examId, startedAt, deletedAt',
            examPacks: 'id, family, origin',
            settings: 'key',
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
