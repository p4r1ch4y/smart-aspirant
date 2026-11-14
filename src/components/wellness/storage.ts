import { EMPTY_TRACKER, type TrackerState } from './engine';

const SESSION_KEY = 'aspirant_wellness_session';
const DAILY_KEY = 'aspirant_wellness_daily';

/** Per-tab state kept in sessionStorage so navigating between pages does not reset the counters. */
export interface SessionMeta {
    tracker: TrackerState;
    lastNudgeAt: number | null;
    snoozedUntil: number;
    pendingBreakAt: number | null;
    /** Focus sessions finished in this tab on `day`; backs up the database count while it catches up. */
    sessions: { day: string; n: number };
}

/** Per-day markers kept in localStorage so a new tab does not repeat today's tip or tonight's sleep nudge. */
export interface DailyMeta {
    methodTipDay: string | null;
    sleepNight: string | null;
}

export const EMPTY_SESSION: SessionMeta = {
    tracker: EMPTY_TRACKER,
    lastNudgeAt: null,
    snoozedUntil: 0,
    pendingBreakAt: null,
    sessions: { day: '', n: 0 },
};
export const EMPTY_DAILY: DailyMeta = { methodTipDay: null, sleepNight: null };

const num = (v: unknown, fb: number): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fb);
const numOrNull = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
const strOrNull = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const obj = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {});

export function parseSessionMeta(raw: string | null): SessionMeta {
    if (!raw) return EMPTY_SESSION;
    try {
        const o = obj(JSON.parse(raw));
        const t = obj(o.tracker);
        const s = obj(o.sessions);
        return {
            tracker: {
                eyeMs: num(t.eyeMs, 0),
                hydrateMs: num(t.hydrateMs, 0),
                sittingMs: num(t.sittingMs, 0),
                lastTickAt: numOrNull(t.lastTickAt),
                lastActiveAt: numOrNull(t.lastActiveAt),
            },
            lastNudgeAt: numOrNull(o.lastNudgeAt),
            snoozedUntil: num(o.snoozedUntil, 0),
            pendingBreakAt: numOrNull(o.pendingBreakAt),
            sessions: { day: strOrNull(s.day) ?? '', n: num(s.n, 0) },
        };
    } catch {
        return EMPTY_SESSION;
    }
}

export function parseDailyMeta(raw: string | null): DailyMeta {
    if (!raw) return EMPTY_DAILY;
    try {
        const o = obj(JSON.parse(raw));
        return { methodTipDay: strOrNull(o.methodTipDay), sleepNight: strOrNull(o.sleepNight) };
    } catch {
        return EMPTY_DAILY;
    }
}

export function loadSessionMeta(): SessionMeta {
    try {
        return parseSessionMeta(sessionStorage.getItem(SESSION_KEY));
    } catch {
        return EMPTY_SESSION;
    }
}

export function saveSessionMeta(m: SessionMeta): void {
    try {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(m));
    } catch {
        // storage blocked: counters live for this page load only
    }
}

export function loadDailyMeta(): DailyMeta {
    try {
        return parseDailyMeta(localStorage.getItem(DAILY_KEY));
    } catch {
        return EMPTY_DAILY;
    }
}

export function saveDailyMeta(m: DailyMeta): void {
    try {
        localStorage.setItem(DAILY_KEY, JSON.stringify(m));
    } catch {
        // storage blocked: the daily markers last for this page load only
    }
}
