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

// ---------- Planner (Today / Week / Backlog) ----------

export type PlannerList = 'today' | 'backlog';
export type PlannerTaskStatus = 'pending' | 'done' | 'skipped';
export type PlannerTaskKind = 'custom' | 'topic' | 'review';
export type PlannerTaskSource = 'user' | 'ai' | 'legacy';

/** One planner task. Derived Today cards (reviews, next new topic) are not stored. */
export interface PlannerTask extends SyncFields {
    id: string;
    title: string;
    minutes: number;
    kind: PlannerTaskKind;
    list: PlannerList;
    /** Day the task is planned for (YYYY-MM-DD); null for backlog items with no day. */
    dateKey: string | null;
    status: PlannerTaskStatus;
    examId: string | null;
    topicId: string | null;
    /** Free text label (book chapter, course video...). */
    subject: string;
    notes: string;
    order: number;
    /** Ids of tasks that must be done first. */
    dependsOn: string[];
    source: PlannerTaskSource;
    confidence: 1 | 2 | 3 | 4 | 5 | null;
    doneAt: number | null;
    createdAt: number;
}

/** Per-day planner state. id equals dateKey. */
export interface PlannerDay extends SyncFields {
    id: string;
    dateKey: string;
    energy: 'low' | 'normal';
    /** Derived-card keys (`r:<examId>:<topicId>`, `n:<examId>:<topicId>`) the user skipped today. */
    dismissed: string[];
    /** Derived-card keys completed today. */
    doneKeys: string[];
    closedAt: number | null;
    reflection: string;
}

/** A user-tracked habit. history holds the day keys it was done. */
export interface Habit extends SyncFields {
    id: string;
    name: string;
    color: string;
    history: string[];
}

/** A course or class the user attends (legacy planner `Course`). */
export interface CourseRecord extends SyncFields {
    id: string;
    name: string;
    schedule: string;
    contextUrl: string;
    rawContext: string;
    description: string;
    keyTopics: string[];
    relevanceToGoal: string;
    importanceScore: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | null;
}

/** Whether the user went to a course session on one day. One row per course per day; id is `${courseId}:${dateKey}`. */
export interface CourseAttendance extends SyncFields {
    id: string;
    courseId: string;
    /** Local calendar day, YYYY-MM-DD. */
    dateKey: string;
    status: 'attended' | 'missed';
}

export type PrivacyMode = 'private-session' | 'guest' | 'guest-drive' | 'account';
