// Records stored in IndexedDB (Dexie). Every record carries updatedAt / deletedAt
// so per-record sync (Phase 3) can do last-write-wins with tombstones.
// Reads must always skip rows where deletedAt !== null.

export interface SyncFields {
    /** epoch ms */
    updatedAt: number;
    /** epoch ms when soft-deleted, else null */
    deletedAt: number | null;
}

/** One exam the user is preparing for. */
export interface Target extends SyncFields {
    id: string;
    /** Built-in pack id (e.g. "upsc-cse") or a pack stored in the examPacks table. */
    examId: string;
    /** Which exam cycle, e.g. 2027. Null if not chosen yet. */
    cycleYear: number | null;
    /** Stage the countdown tracks (e.g. "prelims"). Null = first stage. */
    stageFocus: string | null;
    /** User-entered exam date (YYYY-MM-DD); wins over pack cycle dates. */
    dateOverride: string | null;
    /** Lower number = shown first. */
    priority: number;
    weeklyHours: number | null;
    createdAt: number;
}

export type TopicStatus = 'not-started' | 'in-progress' | 'done';

/** Progress on one syllabus topic, keyed by shared taxonomy where possible. */
export interface TopicProgress extends SyncFields {
    /** `${examId}:${topicId}` */
    id: string;
    examId: string;
    topicId: string;
    status: TopicStatus;
    /** 1 (shaky) .. 5 (mastered) */
    confidence: 1 | 2 | 3 | 4 | 5 | null;
    /** Next revision day (YYYY-MM-DD), set by revision scheduling. */
    reviewOn: string | null;
}

/** A logged block of study (focus timer or manual entry). */
export interface StudySession extends SyncFields {
    id: string;
    /** Local calendar day, YYYY-MM-DD (see src/utils/date.ts). */
    dateKey: string;
    startedAt: number;
    minutes: number;
    examId: string | null;
    subjectId: string | null;
    topicId: string | null;
    /** Free-text label when no syllabus topic is picked. */
    label: string;
    note: string;
    source: 'timer' | 'manual' | 'planner';
}

/** Key-value app settings (active target, onboarding state, privacy mode...). */
export interface SettingRecord extends SyncFields {
    key: string;
    value: unknown;
}

/** What the user did with one study technique. One row per technique; id equals tipId. */
export interface TipProgress extends SyncFields {
    id: string;
    tipId: string;
    /** 1 to 5, or null when not rated. */
    rating: number | null;
    /** Indexes of the checklist steps the user ticked, ascending. */
    checkedSteps: number[];
    /** epoch ms when bookmarked, else null. */
    savedAt: number | null;
    /** The user says they now use this technique. */
    markedAsComplete: boolean;
}

export type PrivacyMode = 'private-session' | 'guest' | 'guest-drive' | 'account';
