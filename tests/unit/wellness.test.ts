import { describe, expect, it } from 'vitest';
import {
    ACTIVE_WINDOW_MS, EMPTY_TRACKER, IDLE_RESET_MS, MAX_TICK_MS, MIN, TIP_IDS, advanceTracker, inQuietHours,
    nextNudge, pickTip, resetAfter, sleepNightKey, type EngineInput,
} from '@/components/wellness/engine';
import { DEFAULT_PREFS, parsePrefs } from '@/components/wellness/prefs';
import { describeNudge } from '@/components/wellness/content';
import { parseDailyMeta, parseSessionMeta } from '@/components/wellness/storage';

const base = (over: Partial<EngineInput> = {}): EngineInput => ({
    now: 1_000_000_000,
    visible: true,
    active: true,
    minuteOfDay: 14 * 60,
    todayKey: '2026-11-15',
    activeMsSinceLastEyeBreak: 0,
    activeMsSinceLastHydration: 0,
    activeMsSinceLastBreak: 0,
    lastNudgeAt: null,
    snoozedUntil: 0,
    focus: { running: false },
    sessionsCompletedToday: 0,
    pendingBreakAt: null,
    lastMethodTipDay: '2026-11-15',
    lastSleepNight: null,
    prefs: parsePrefs({}),
    ...over,
});

describe('nextNudge: individual kinds', () => {
    it('shows nothing when nothing is due', () => {
        expect(nextNudge(base())).toBeNull();
    });
    it('eye nudge after 20 minutes of active time, not before', () => {
        expect(nextNudge(base({ activeMsSinceLastEyeBreak: 20 * MIN - 1 }))).toBeNull();
        expect(nextNudge(base({ activeMsSinceLastEyeBreak: 20 * MIN }))?.kind).toBe('eye');
    });
    it('hydrate-move after 60 minutes', () => {
        expect(nextNudge(base({ activeMsSinceLastHydration: 59 * MIN }))).toBeNull();
        expect(nextNudge(base({ activeMsSinceLastHydration: 60 * MIN }))?.kind).toBe('hydrate-move');
    });
    it('long-sitting after 90 minutes and wins over hydrate-move', () => {
        const n = nextNudge(base({ activeMsSinceLastBreak: 90 * MIN, activeMsSinceLastHydration: 70 * MIN }));
        expect(n?.kind).toBe('long-sitting');
    });
    it('pomodoro-break: short break normally, long on every 4th session', () => {
        const at = 1_000_000_000 - MIN;
        expect(nextNudge(base({ pendingBreakAt: at, sessionsCompletedToday: 1 }))).toEqual({ kind: 'pomodoro-break', longBreak: false });
        expect(nextNudge(base({ pendingBreakAt: at, sessionsCompletedToday: 3 }))?.longBreak).toBe(false);
        expect(nextNudge(base({ pendingBreakAt: at, sessionsCompletedToday: 4 }))?.longBreak).toBe(true);
        expect(nextNudge(base({ pendingBreakAt: at, sessionsCompletedToday: 8 }))?.longBreak).toBe(true);
    });
    it('a stale pending break is dropped after 15 minutes', () => {
        expect(nextNudge(base({ pendingBreakAt: 1_000_000_000 - 16 * MIN }))).toBeNull();
    });
    it('method-tip once per day on active use, rotating', () => {
        const n = nextNudge(base({ lastMethodTipDay: '2026-11-14' }));
        expect(n?.kind).toBe('method-tip');
        expect(n?.tipId).toBe(pickTip('2026-11-15'));
        expect(nextNudge(base({ lastMethodTipDay: '2026-11-15' }))).toBeNull();
        expect(nextNudge(base({ lastMethodTipDay: null, active: false }))).toBeNull();
    });
    it('tip rotation visits every method over consecutive days', () => {
        const days = ['2026-11-15', '2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19'];
        expect(new Set(days.map(pickTip))).toEqual(new Set(TIP_IDS));
    });
    it('sleep nudge after 23:00, once per night, even inside quiet hours', () => {
        const late = base({ minuteOfDay: 23 * 60 + 45 });
        expect(nextNudge(late)?.kind).toBe('sleep');
        expect(nextNudge({ ...late, lastSleepNight: '2026-11-15' })).toBeNull();
        expect(nextNudge(base({ minuteOfDay: 22 * 60 + 59 }))).toBeNull();
    });
    it('sleep night key after midnight belongs to the previous date', () => {
        expect(sleepNightKey('2026-11-16', 30)).toBe('2026-11-15');
        expect(sleepNightKey('2026-11-16', 6 * 60)).toBe('2026-11-16');
        const after = base({ todayKey: '2026-11-16', minuteOfDay: 30, lastSleepNight: '2026-11-15' });
        expect(nextNudge(after)).toBeNull();
    });
});

describe('nextNudge: global rules', () => {
    const due = { activeMsSinceLastEyeBreak: 20 * MIN, activeMsSinceLastHydration: 60 * MIN };
    it('never when the page is hidden', () => {
        expect(nextNudge(base({ ...due, visible: false }))).toBeNull();
    });
    it('10 minute gap between nudges, except the eye break', () => {
        const now = 1_000_000_000;
        expect(nextNudge(base({ activeMsSinceLastHydration: 60 * MIN, lastNudgeAt: now - 9 * MIN }))).toBeNull();
        expect(nextNudge(base({ activeMsSinceLastHydration: 60 * MIN, lastNudgeAt: now - 10 * MIN }))?.kind).toBe('hydrate-move');
        expect(nextNudge(base({ activeMsSinceLastEyeBreak: 20 * MIN, lastNudgeAt: now - MIN }))?.kind).toBe('eye');
    });
    it('while a focus timer runs only eye nudges appear', () => {
        const running = { focus: { running: true } };
        expect(nextNudge(base({ ...running, activeMsSinceLastHydration: 90 * MIN, activeMsSinceLastBreak: 90 * MIN, lastMethodTipDay: null }))).toBeNull();
        expect(nextNudge(base({ ...running, minuteOfDay: 23 * 60 + 40 }))).toBeNull();
        expect(nextNudge(base({ ...running, pendingBreakAt: 1_000_000_000 - MIN }))).toBeNull();
        expect(nextNudge(base({ ...running, activeMsSinceLastEyeBreak: 20 * MIN }))?.kind).toBe('eye');
    });
    it('snooze blocks everything until it expires', () => {
        const now = 1_000_000_000;
        expect(nextNudge(base({ ...due, snoozedUntil: now + 1 }))).toBeNull();
        expect(nextNudge(base({ ...due, snoozedUntil: now }))?.kind).toBe('eye');
    });
    it('master switch, per-kind toggles and pause-today', () => {
        expect(nextNudge(base({ ...due, prefs: parsePrefs({ enabled: false }) }))).toBeNull();
        const noEye = parsePrefs({ kinds: { ...DEFAULT_PREFS.kinds, eye: false } });
        expect(nextNudge(base({ ...due, prefs: noEye }))?.kind).toBe('hydrate-move');
        expect(nextNudge(base({ ...due, prefs: parsePrefs({ pausedDay: '2026-11-15' }) }))).toBeNull();
        expect(nextNudge(base({ ...due, prefs: parsePrefs({ pausedDay: '2026-11-14' }) }))?.kind).toBe('eye');
    });
    it('quiet hours silence everything except sleep, including across midnight', () => {
        const quiet = { minuteOfDay: 2 * 60, lastSleepNight: '2026-11-14' };
        expect(nextNudge(base({ ...due, ...quiet }))).toBeNull();
        expect(nextNudge(base({ ...due, minuteOfDay: 23 * 60 + 30 }))?.kind).toBe('sleep');
        expect(nextNudge(base({ ...due, minuteOfDay: 6 * 60 }))?.kind).toBe('eye');
    });
});

describe('inQuietHours', () => {
    it('handles wrap, same-day and degenerate windows', () => {
        expect(inQuietHours(23 * 60 + 30, '23:30', '06:00')).toBe(true);
        expect(inQuietHours(23 * 60 + 29, '23:30', '06:00')).toBe(false);
        expect(inQuietHours(5 * 60 + 59, '23:30', '06:00')).toBe(true);
        expect(inQuietHours(6 * 60, '23:30', '06:00')).toBe(false);
        expect(inQuietHours(13 * 60, '12:00', '14:00')).toBe(true);
        expect(inQuietHours(13 * 60, '12:00', '12:00')).toBe(false);
        expect(inQuietHours(13 * 60, 'bad', '12:00')).toBe(false);
    });
});

describe('active-time tracker', () => {
    const T0 = 1_000_000;
    const tick = (s = EMPTY_TRACKER, over: Partial<Parameters<typeof advanceTracker>[1]> = {}) =>
        advanceTracker(s, { now: T0, visible: true, lastInputAt: T0, timerRunning: false, ...over });

    it('counts time only with a visible page and recent input', () => {
        let s = tick();
        s = tick(s, { now: T0 + 5000, lastInputAt: T0 + 4000 });
        expect(s.eyeMs).toBe(5000);
        s = tick(s, { now: T0 + 10_000, lastInputAt: T0 + 4000, visible: false });
        expect(s.eyeMs).toBe(5000);
    });
    it('stops counting after 2 minutes without input', () => {
        let s = tick();
        s = tick(s, { now: T0 + ACTIVE_WINDOW_MS, lastInputAt: T0 });
        expect(s.eyeMs).toBe(MAX_TICK_MS);
        const before = s.eyeMs;
        s = tick(s, { now: T0 + ACTIVE_WINDOW_MS + 5000, lastInputAt: T0 });
        expect(s.eyeMs).toBe(before);
    });
    it('a running focus timer counts without input', () => {
        let s = tick(EMPTY_TRACKER, { lastInputAt: null, timerRunning: true });
        s = tick(s, { now: T0 + 5000, lastInputAt: null, timerRunning: true });
        expect(s.sittingMs).toBe(5000);
    });
    it('caps one tick so a sleeping laptop is not counted', () => {
        let s = tick();
        s = tick(s, { now: T0 + 3_600_000, lastInputAt: T0 + 3_600_000 });
        expect(s.hydrateMs).toBe(MAX_TICK_MS);
    });
    it('5 minutes idle resets continuous sitting but not the eye counter', () => {
        let s = tick();
        s = tick(s, { now: T0 + 5000, lastInputAt: T0 + 5000 });
        expect(s.sittingMs).toBe(5000);
        s = tick(s, { now: T0 + 5000 + IDLE_RESET_MS, lastInputAt: T0 + 5000, visible: false });
        expect(s.sittingMs).toBe(0);
        expect(s.eyeMs).toBe(5000);
    });
    it('completion resets the matching counters', () => {
        const s = { ...EMPTY_TRACKER, eyeMs: 9, hydrateMs: 8, sittingMs: 7 };
        expect(resetAfter(s, 'eye')).toMatchObject({ eyeMs: 0, hydrateMs: 8, sittingMs: 7 });
        expect(resetAfter(s, 'hydrate-move')).toMatchObject({ eyeMs: 9, hydrateMs: 0, sittingMs: 0 });
        expect(resetAfter(s, 'pomodoro-break')).toMatchObject({ eyeMs: 0, hydrateMs: 8, sittingMs: 0 });
        expect(resetAfter(s, 'method-tip')).toBe(s);
    });
});

describe('prefs and storage parsing', () => {
    it('falls back to safe defaults for junk', () => {
        expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
        expect(parsePrefs('x')).toEqual(DEFAULT_PREFS);
        const p = parsePrefs({ enabled: 'no', quietStart: '25:99', kinds: { eye: false, sleep: 3 }, pausedDay: 5 });
        expect(p.enabled).toBe(true);
        expect(p.quietStart).toBe('23:30');
        expect(p.kinds.eye).toBe(false);
        expect(p.kinds.sleep).toBe(true);
        expect(p.pausedDay).toBeNull();
    });
    it('keeps valid values', () => {
        const p = parsePrefs({ enabled: false, quietStart: '22:00', quietEnd: '07:30', pausedDay: '2026-11-15' });
        expect(p).toMatchObject({ enabled: false, quietStart: '22:00', quietEnd: '07:30', pausedDay: '2026-11-15' });
    });
    it('storage parsers survive corrupt JSON', () => {
        expect(parseSessionMeta('{nope').snoozedUntil).toBe(0);
        expect(parseSessionMeta(JSON.stringify({ tracker: { eyeMs: -5, hydrateMs: 'x' }, snoozedUntil: 7 })).tracker.eyeMs).toBe(0);
        expect(parseSessionMeta(JSON.stringify({ snoozedUntil: 7 })).snoozedUntil).toBe(7);
        expect(parseDailyMeta('[]').methodTipDay).toBeNull();
    });
});

describe('copy', () => {
    it('has no em or en dashes and links tips to study technique pages', () => {
        const nudges = [
            { kind: 'eye' as const }, { kind: 'hydrate-move' as const }, { kind: 'long-sitting' as const }, { kind: 'sleep' as const },
            { kind: 'pomodoro-break' as const, longBreak: true }, { kind: 'pomodoro-break' as const, longBreak: false },
            ...TIP_IDS.map(tipId => ({ kind: 'method-tip' as const, tipId })),
        ];
        for (const n of nudges) {
            const c = describeNudge(n);
            expect(`${c.title} ${c.body} ${c.primary} ${c.link?.label ?? ''}`).not.toMatch(/[–—]/);
        }
        for (const tipId of TIP_IDS) expect(describeNudge({ kind: 'method-tip', tipId }).link?.href).toBe(`/study-techniques?tip=${tipId}`);
    });
});
