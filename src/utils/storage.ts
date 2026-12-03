
import type { z } from '@/utils/zod';
import { AppState, DayPlan, UserProfile } from "@/types/tracker";
import {
  AppStateSchema, CourseSchema, CustomHabitSchema, DayPlanSchema, ExamTargetSchema, RoadmapItemSchema,
  TaskSchema, UserProfileSchema, VideoCourseSchema, VideoNoteSchema,
} from "@/types/trackerSchema";

const KEY = 'gemini_adaptive_planner_v1';
/** Untouched copy of a save that needed repair, so nothing a user wrote is ever lost. */
export const BACKUP_KEY = `${KEY}:before-repair`;

const VIEWS: readonly AppState['view'][] = ['LANDING', 'ONBOARDING', 'DASHBOARD', 'STUDY_MODE'];
type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);

function one<T>(value: unknown, schema: z.ZodType<T>): T | null {
  const r = schema.safeParse(value);
  return r.success ? r.data : null;
}

/** Keeps every valid item of an array and drops the rest. */
function many<T>(value: unknown, schema: z.ZodType<T>): T[] {
  if (!Array.isArray(value)) return [];
  const out: T[] = [];
  for (const v of value) {
    const r = schema.safeParse(v);
    if (r.success) out.push(r.data);
  }
  return out;
}

function salvageDay(value: unknown): DayPlan | null {
  const strict = one(value, DayPlanSchema);
  if (strict) return strict as DayPlan;
  if (!isRec(value) || typeof value.id !== 'string' || typeof value.date !== 'string') return null;
  return { id: value.id, date: value.date, tasks: many(value.tasks, TaskSchema) } as DayPlan;
}

function salvageProfile(value: unknown): UserProfile | null {
  const strict = one(value, UserProfileSchema);
  if (strict) return strict as UserProfile;
  if (!isRec(value) || typeof value.name !== 'string') return null;
  const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  const level = value.experienceLevel;
  return {
    name: value.name,
    email: typeof value.email === 'string' ? value.email : undefined,
    mainGoal: typeof value.mainGoal === 'string' ? value.mainGoal : '',
    courses: many(value.courses, CourseSchema),
    syllabus: typeof value.syllabus === 'string' ? value.syllabus : undefined,
    availabilityHours: num(value.availabilityHours, 2),
    experienceLevel: level === 'INTERMEDIATE' || level === 'ADVANCED' ? level : 'BEGINNER',
    xp: num(value.xp, 0),
    streak: num(value.streak, 0),
    customHabits: many(value.customHabits, CustomHabitSchema),
  } as UserProfile;
}

/**
 * Best-effort repair of a saved state that fails the strict schema (older app versions,
 * hand edits): every valid piece is kept, invalid items are dropped. Null if it is not a
 * tracker save at all.
 */
export const salvageState = (input: unknown): AppState | null => {
  if (!isRec(input)) return null;
  const known = ['userProfile', 'roadmap', 'history', 'backlog', 'currentDayPlan'];
  if (!known.some(k => k in input)) return null;
  const history = Array.isArray(input.history) ? input.history.map(salvageDay).filter((d): d is DayPlan => d !== null) : [];
  return {
    view: VIEWS.includes(input.view as AppState['view']) ? (input.view as AppState['view']) : 'LANDING',
    userProfile: salvageProfile(input.userProfile),
    roadmap: many(input.roadmap, RoadmapItemSchema),
    currentDayPlan: salvageDay(input.currentDayPlan),
    history,
    backlog: many(input.backlog, TaskSchema),
    activeTaskId: typeof input.activeTaskId === 'string' ? input.activeTaskId : null,
    videoCourses: many(input.videoCourses, VideoCourseSchema),
    videoNotes: many(input.videoNotes, VideoNoteSchema),
    examTarget: one(input.examTarget, ExamTargetSchema) ?? undefined,
  } as AppState;
};

export const saveState = (state: AppState) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.error("Failed to save state", e);
  }
};

export const loadState = (): AppState | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      keepBackup(raw);
      return null;
    }
    if (validateState(parsed)) return parsed;
    // The app saves right after loading, so repair what we can and keep the original first.
    keepBackup(raw);
    console.warn('Saved planner data needed repair; the original is kept under', BACKUP_KEY);
    return salvageState(parsed);
  } catch {
    return null;
  }
};

/** Stores the raw save once; an existing backup is never overwritten. */
function keepBackup(raw: string): void {
  try {
    if (localStorage.getItem(BACKUP_KEY) === null) localStorage.setItem(BACKUP_KEY, raw);
  } catch {
    // storage full or blocked: nothing more we can do here
  }
}

/** Full structural check (every nested task, plan, course and video), not just top-level keys. */
export const validateState = (input: unknown): input is AppState => AppStateSchema.safeParse(input).success;

/** Removes this device's saved copy of the app state. */
export const clearSavedState = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // storage blocked; nothing to clear
  }
};
