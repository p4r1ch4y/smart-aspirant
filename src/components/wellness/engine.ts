// Pure wellness-nudge engine. No DOM, no storage, no clock: everything arrives through the input,
// so every rule below is unit-tested. The host (useWellness.ts) feeds it and renders the result.

import type { NudgeKind, WellnessPrefs } from './prefs';

export const MIN = 60_000;
export const EYE_AFTER_MS = 20 * MIN;
export const HYDRATE_AFTER_MS = 60 * MIN;
export const SITTING_AFTER_MS = 90 * MIN;
export const MIN_GAP_MS = 10 * MIN;
export const SNOOZE_MS = 30 * MIN;
export const AUTOHIDE_SNOOZE_MS = 10 * MIN;
/** A finished-session break suggestion is dropped if it could not be shown within this time. */
export const PENDING_BREAK_TTL_MS = 15 * MIN;
/** Input within this window keeps the aspirant "active". */
export const ACTIVE_WINDOW_MS = 2 * MIN;
/** Inactive this long counts as a real break and resets the continuous-sitting counter. */
export const IDLE_RESET_MS = 5 * MIN;
/** A single tracker tick never adds more than this, so a sleeping laptop is not counted. */
export const MAX_TICK_MS = 15_000;
/** Sleep nudge window in local minutes of day: 23:00 until 04:00. */
export const SLEEP_FROM_MIN = 23 * 60;
export const SLEEP_UNTIL_MIN = 4 * 60;
export const LONG_BREAK_EVERY = 4;

/** Ids of the study techniques nudges can suggest. Each must exist in STUDY_TIPS (src/data/studyTips.ts); tests/unit/studyTips.test.ts checks it. */
export const TIP_IDS = ['pomodoro', 'lozanov', 'active-recall', 'spaced-repetition', 'feynman'] as const;
export type TipId = (typeof TIP_IDS)[number];

export interface Nudge {
    kind: NudgeKind;
    /** method-tip only. */
    tipId?: TipId;
    /** pomodoro-break only: true on every 4th session (suggest 15 to 30 minutes instead of 5). */
    longBreak?: boolean;
}

export interface EngineInput {
    now: number;
    /** document.visibilityState === 'visible'. */
    visible: boolean;
    /** Recent input or a running focus timer. */
    active: boolean;
    /** Local minutes since midnight (hour * 60 + minute). */
    minuteOfDay: number;
    /** Local date key YYYY-MM-DD. */
    todayKey: string;
    activeMsSinceLastEyeBreak: number;
    activeMsSinceLastHydration: number;
    /** Continuous active time without a break. */
    activeMsSinceLastBreak: number;
    lastNudgeAt: number | null;
    snoozedUntil: number;
    focus: { running: boolean };
    sessionsCompletedToday: number;
    /** When a focus session last finished and its break nudge has not been shown yet. */
    pendingBreakAt: number | null;
    lastMethodTipDay: string | null;
    lastSleepNight: string | null;
    prefs: WellnessPrefs;
}

export function parseHHMM(text: string): number | null {
    const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(text);
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Quiet window that may wrap past midnight (23:30 to 06:00). Equal or invalid bounds mean no quiet hours. */
export function inQuietHours(minuteOfDay: number, start: string, end: string): boolean {
    const s = parseHHMM(start);
    const e = parseHHMM(end);
    if (s === null || e === null || s === e) return false;
    return s < e ? minuteOfDay >= s && minuteOfDay < e : minuteOfDay >= s || minuteOfDay < e;
}

function dayNumber(key: string): number {
    const [y, m, d] = key.split('-').map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

/** The tip for a day: rotates through the list, one step per calendar day. */
export function pickTip(todayKey: string): TipId {
    const n = dayNumber(todayKey);
    return TIP_IDS[((n % TIP_IDS.length) + TIP_IDS.length) % TIP_IDS.length];
}

/** The evening a sleep nudge belongs to: after midnight it still counts as the previous date. */
export function sleepNightKey(todayKey: string, minuteOfDay: number): string {
    if (minuteOfDay >= SLEEP_UNTIL_MIN) return todayKey;
    const prev = new Date((dayNumber(todayKey) - 1) * 86_400_000);
    return prev.toISOString().slice(0, 10);
}

function inSleepWindow(minuteOfDay: number): boolean {
    return minuteOfDay >= SLEEP_FROM_MIN || minuteOfDay < SLEEP_UNTIL_MIN;
}

/** The next nudge to show, or null. The caller shows at most one at a time. */
export function nextNudge(i: EngineInput): Nudge | null {
    const { prefs } = i;
    if (!i.visible || !prefs.enabled) return null;
    if (prefs.pausedDay === i.todayKey) return null;
    if (i.now < i.snoozedUntil) return null;

    const quiet = inQuietHours(i.minuteOfDay, prefs.quietStart, prefs.quietEnd);
    const gapOk = i.lastNudgeAt === null || i.now - i.lastNudgeAt >= MIN_GAP_MS;
    const eyeDue = prefs.kinds.eye && !quiet && i.activeMsSinceLastEyeBreak >= EYE_AFTER_MS;

    // While a focus timer runs, only the eye break may interrupt.
    if (i.focus.running) return eyeDue ? { kind: 'eye' } : null;

    if (gapOk && !quiet && prefs.kinds['pomodoro-break'] && i.pendingBreakAt !== null) {
        const fresh = i.now - i.pendingBreakAt <= PENDING_BREAK_TTL_MS;
        if (fresh) {
            const n = i.sessionsCompletedToday;
            return { kind: 'pomodoro-break', longBreak: n > 0 && n % LONG_BREAK_EVERY === 0 };
        }
    }

    // The eye break is exempt from the 10 minute gap.
    if (eyeDue) return { kind: 'eye' };
    if (!gapOk) return null;

    if (
        prefs.kinds.sleep &&
        inSleepWindow(i.minuteOfDay) &&
        i.lastSleepNight !== sleepNightKey(i.todayKey, i.minuteOfDay)
    ) {
        return { kind: 'sleep' };
    }
    if (quiet) return null;
    if (prefs.kinds['long-sitting'] && i.activeMsSinceLastBreak >= SITTING_AFTER_MS) return { kind: 'long-sitting' };
    if (prefs.kinds['hydrate-move'] && i.activeMsSinceLastHydration >= HYDRATE_AFTER_MS) return { kind: 'hydrate-move' };
    if (prefs.kinds['method-tip'] && i.active && i.lastMethodTipDay !== i.todayKey) {
        return { kind: 'method-tip', tipId: pickTip(i.todayKey) };
    }
    return null;
}

// ---------- Active-time tracker (pure step) ----------

export interface TrackerState {
    eyeMs: number;
    hydrateMs: number;
    sittingMs: number;
    lastTickAt: number | null;
    lastActiveAt: number | null;
}

export const EMPTY_TRACKER: TrackerState = { eyeMs: 0, hydrateMs: 0, sittingMs: 0, lastTickAt: null, lastActiveAt: null };

export interface TickInput {
    now: number;
    visible: boolean;
    /** Timestamp of the last pointer, key, touch or scroll event; null if none yet. */
    lastInputAt: number | null;
    timerRunning: boolean;
}

export function isActive(t: TickInput): boolean {
    if (!t.visible) return false;
    return t.timerRunning || (t.lastInputAt !== null && t.now - t.lastInputAt <= ACTIVE_WINDOW_MS);
}

/** Adds the time since the last tick to every counter, but only while the aspirant is active. */
export function advanceTracker(s: TrackerState, t: TickInput): TrackerState {
    const delta = s.lastTickAt === null ? 0 : Math.min(MAX_TICK_MS, Math.max(0, t.now - s.lastTickAt));
    if (isActive(t)) {
        return {
            eyeMs: s.eyeMs + delta,
            hydrateMs: s.hydrateMs + delta,
            sittingMs: s.sittingMs + delta,
            lastTickAt: t.now,
            lastActiveAt: t.now,
        };
    }
    const idleLong = s.lastActiveAt !== null && t.now - s.lastActiveAt >= IDLE_RESET_MS;
    return { ...s, sittingMs: idleLong ? 0 : s.sittingMs, lastTickAt: t.now };
}

/** Counters to reset when a nudge is completed or dismissed (not when snoozed). */
export function resetAfter(s: TrackerState, kind: NudgeKind): TrackerState {
    switch (kind) {
        case 'eye':
            return { ...s, eyeMs: 0 };
        case 'hydrate-move':
            return { ...s, hydrateMs: 0, sittingMs: 0 };
        case 'pomodoro-break':
        case 'long-sitting':
            return { ...s, eyeMs: 0, sittingMs: 0 };
        default:
            return s;
    }
}
