// Pure focus-timer math. State is timestamp based, so reloads, background tabs and
// throttled timers never drift: elapsed = (now or pausedAt) - startedAt - pausedTotalMs.

export const TIMER_STORAGE_KEY = 'aspirant_focus_timer';
export const MAX_SESSION_MIN = 720;

export type TimerMode = 'countdown' | 'free';

export interface TimerContext {
    examId: string | null;
    subjectId: string | null;
    topicId: string | null;
    label: string;
}

export interface TimerState {
    v: 1;
    mode: TimerMode;
    /** Minutes to count down from; null in free mode. */
    targetMin: number | null;
    startedAt: number;
    pausedTotalMs: number;
    /** Set while paused. */
    pausedAt: number | null;
    ctx: TimerContext;
}

/** Whole minutes 1..720 from text, or null when invalid. */
export function parseMinutesInput(text: string): number | null {
    const t = text.trim();
    if (!/^\d{1,3}$/.test(t)) return null;
    const n = Number(t);
    return n >= 1 && n <= MAX_SESSION_MIN ? n : null;
}

export function startTimer(now: number, mode: TimerMode, targetMin: number | null, ctx: TimerContext): TimerState {
    return {
        v: 1,
        mode,
        targetMin: mode === 'countdown' ? targetMin : null,
        startedAt: now,
        pausedTotalMs: 0,
        pausedAt: null,
        ctx,
    };
}

export function isPaused(s: TimerState): boolean {
    return s.pausedAt !== null;
}

export function pauseTimer(s: TimerState, now: number): TimerState {
    return s.pausedAt === null ? { ...s, pausedAt: now } : s;
}

export function resumeTimer(s: TimerState, now: number): TimerState {
    if (s.pausedAt === null) return s;
    return { ...s, pausedAt: null, pausedTotalMs: s.pausedTotalMs + Math.max(0, now - s.pausedAt) };
}

export function elapsedMs(s: TimerState, now: number): number {
    const end = s.pausedAt ?? now;
    return Math.max(0, end - s.startedAt - s.pausedTotalMs);
}

/** Milliseconds left in countdown mode (never negative); null in free mode. */
export function remainingMs(s: TimerState, now: number): number | null {
    if (s.mode !== 'countdown' || s.targetMin === null) return null;
    return Math.max(0, s.targetMin * 60_000 - elapsedMs(s, now));
}

/** Minutes to log for an elapsed time: rounded, at least 1, at most 720. */
export function sessionMinutes(ms: number): number {
    return Math.min(MAX_SESSION_MIN, Math.max(1, Math.round(ms / 60_000)));
}

/** Seconds shown on the clock face: remaining (rounded up) when counting down, else elapsed. */
export function displaySeconds(s: TimerState, now: number): number {
    const rem = remainingMs(s, now);
    return rem === null ? Math.floor(elapsedMs(s, now) / 1000) : Math.ceil(rem / 1000);
}

/** Ring fill 0..1: time left when counting down, position inside the hour when free. */
export function ringFraction(s: TimerState, now: number): number {
    if (s.mode === 'countdown' && s.targetMin) {
        return Math.min(1, Math.max(0, (remainingMs(s, now) ?? 0) / (s.targetMin * 60_000)));
    }
    return (elapsedMs(s, now) % 3_600_000) / 3_600_000;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** `mm:ss`, or `h:mm:ss` from one hour. */
export function formatClock(totalSeconds: number): string {
    const t = Math.max(0, Math.floor(totalSeconds));
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    const s = t % 60;
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** `1h 25m`, `45m`, `0m`. */
export function formatMinutes(min: number): string {
    const m = Math.max(0, Math.round(min));
    const h = Math.floor(m / 60);
    return h > 0 ? `${h}h ${m % 60}m` : `${m}m`;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStrOrNull = (v: unknown): v is string | null => v === null || typeof v === 'string';

/** Validates persisted JSON. Anything malformed yields null (treated as no timer). */
export function parseTimerState(raw: string | null): TimerState | null {
    if (!raw) return null;
    let o: unknown;
    try {
        o = JSON.parse(raw);
    } catch {
        return null;
    }
    if (typeof o !== 'object' || o === null) return null;
    const r = o as Record<string, unknown>;
    if (r.v !== 1 || (r.mode !== 'countdown' && r.mode !== 'free')) return null;
    if (!isNum(r.startedAt) || r.startedAt <= 0) return null;
    if (!isNum(r.pausedTotalMs) || r.pausedTotalMs < 0) return null;
    if (r.pausedAt !== null && !isNum(r.pausedAt)) return null;
    let targetMin: number | null = null;
    if (r.mode === 'countdown') {
        if (!isNum(r.targetMin) || r.targetMin < 1 || r.targetMin > MAX_SESSION_MIN) return null;
        targetMin = r.targetMin;
    }
    const c = r.ctx as Record<string, unknown> | null;
    if (typeof c !== 'object' || c === null) return null;
    if (!isStrOrNull(c.examId) || !isStrOrNull(c.subjectId) || !isStrOrNull(c.topicId) || typeof c.label !== 'string') return null;
    return {
        v: 1,
        mode: r.mode,
        targetMin,
        startedAt: r.startedAt,
        pausedTotalMs: r.pausedTotalMs,
        pausedAt: r.pausedAt as number | null,
        ctx: { examId: c.examId, subjectId: c.subjectId, topicId: c.topicId, label: c.label },
    };
}

export function serializeTimer(s: TimerState): string {
    return JSON.stringify(s);
}
