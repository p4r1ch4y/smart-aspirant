'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTimerState } from '@/components/focus/timerStore';
import { useSessions } from '@/db/hooks';
import { toLocalDateKey } from '@/utils/date';
import {
    AUTOHIDE_SNOOZE_MS, SNOOZE_MS, advanceTracker, isActive, nextNudge, resetAfter, sleepNightKey, type Nudge,
} from './engine';
import type { WellnessPrefs } from './prefs';
import {
    loadDailyMeta, loadSessionMeta, saveDailyMeta, saveSessionMeta, type DailyMeta, type SessionMeta,
} from './storage';

export type NudgeAction = 'done' | 'snooze' | 'timeout';

const TICK_MS = 5000;
const INPUT_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'scroll', 'wheel'] as const;

/**
 * Tracks active time and decides when to show a nudge. Returns the visible nudge (at most one) and a
 * resolver. `done` also covers Esc dismissal: it resets that kind's counters. `snooze` is 30 minutes,
 * `timeout` (auto-hide) is 10 minutes; neither resets counters.
 */
export function useWellness(prefs: WellnessPrefs | null): { nudge: Nudge | null; resolve: (a: NudgeAction) => void } {
    const [nudge, setNudge] = useState<Nudge | null>(null);
    const nudgeRef = useRef<Nudge | null>(null);
    const meta = useRef<SessionMeta | null>(null);
    const daily = useRef<DailyMeta | null>(null);
    const lastInputAt = useRef<number | null>(null);

    const timer = useTimerState();
    const timerRunning = timer !== null && timer.pausedAt === null;
    const todayKey = toLocalDateKey();
    const dbSessions = useSessions(todayKey, todayKey)?.length ?? 0;

    // Latest values for the single interval below.
    const latest = useRef({ prefs, timerRunning, dbSessions });
    useEffect(() => {
        latest.current = { prefs, timerRunning, dbSessions };
    });

    const show = useCallback((n: Nudge | null) => {
        nudgeRef.current = n;
        setNudge(n);
    }, []);

    const persist = useCallback(() => {
        if (meta.current) saveSessionMeta(meta.current);
        if (daily.current) saveDailyMeta(daily.current);
    }, []);

    // Input listeners: only the timestamp of the last input matters.
    useEffect(() => {
        const mark = () => {
            lastInputAt.current = Date.now();
        };
        for (const e of INPUT_EVENTS) window.addEventListener(e, mark, { passive: true, capture: true });
        return () => {
            for (const e of INPUT_EVENTS) window.removeEventListener(e, mark, { capture: true });
        };
    }, []);

    // A focus timer that goes from existing to cleared means a session finished (or was discarded).
    const prevTimer = useRef<boolean | null>(null);
    const hasTimer = timer !== null;
    useEffect(() => {
        if (meta.current === null) meta.current = loadSessionMeta();
        const m = meta.current;
        if (prevTimer.current === true && !hasTimer) {
            const day = toLocalDateKey();
            m.sessions = { day, n: (m.sessions.day === day ? m.sessions.n : 0) + 1 };
            m.pendingBreakAt = Date.now();
            persist();
        }
        prevTimer.current = hasTimer;
    }, [hasTimer, persist]);

    // The scheduler: one interval, evaluated every few seconds.
    useEffect(() => {
        meta.current ??= loadSessionMeta();
        daily.current ??= loadDailyMeta();
        const tick = () => {
            const m = meta.current;
            const d = daily.current;
            const { prefs: p, timerRunning: running, dbSessions: dbCount } = latest.current;
            if (!m || !d) return;
            const now = Date.now();
            const visible = document.visibilityState === 'visible';
            const tickIn = { now, visible, lastInputAt: lastInputAt.current, timerRunning: running };
            m.tracker = advanceTracker(m.tracker, tickIn);

            const day = toLocalDateKey(new Date(now));
            const localN = m.sessions.day === day ? m.sessions.n : 0;
            const cur = nudgeRef.current;
            if (cur && ((running && cur.kind !== 'eye') || (p && !nudgeAllowed(p, cur, day)))) show(null);
            else if (!cur && p) {
                const date = new Date(now);
                const minuteOfDay = date.getHours() * 60 + date.getMinutes();
                const next = nextNudge({
                    now,
                    visible,
                    active: isActive(tickIn),
                    minuteOfDay,
                    todayKey: day,
                    activeMsSinceLastEyeBreak: m.tracker.eyeMs,
                    activeMsSinceLastHydration: m.tracker.hydrateMs,
                    activeMsSinceLastBreak: m.tracker.sittingMs,
                    lastNudgeAt: m.lastNudgeAt,
                    snoozedUntil: m.snoozedUntil,
                    focus: { running },
                    sessionsCompletedToday: Math.max(dbCount, localN),
                    pendingBreakAt: m.pendingBreakAt,
                    lastMethodTipDay: d.methodTipDay,
                    lastSleepNight: d.sleepNight,
                    prefs: p,
                });
                if (next) {
                    m.lastNudgeAt = now;
                    if (next.kind === 'pomodoro-break') m.pendingBreakAt = null;
                    if (next.kind === 'method-tip') d.methodTipDay = day;
                    if (next.kind === 'sleep') d.sleepNight = sleepNightKey(day, minuteOfDay);
                    show(next);
                }
            }
            persist();
        };
        tick();
        const id = setInterval(tick, TICK_MS);
        return () => clearInterval(id);
    }, [persist, show]);

    const resolve = useCallback(
        (action: NudgeAction) => {
            const cur = nudgeRef.current;
            const m = meta.current;
            if (!cur || !m) return;
            const now = Date.now();
            if (action === 'done') m.tracker = resetAfter(m.tracker, cur.kind);
            else m.snoozedUntil = now + (action === 'snooze' ? SNOOZE_MS : AUTOHIDE_SNOOZE_MS);
            m.lastNudgeAt = now;
            show(null);
            persist();
        },
        [persist, show],
    );

    // Turning a kind off, the master switch off, or pausing hides a visible nudge at once.
    const allowed = nudge !== null && prefs !== null && nudgeAllowed(prefs, nudge, todayKey);
    return { nudge: allowed ? nudge : null, resolve };
}

function nudgeAllowed(p: WellnessPrefs, n: Nudge, todayKey: string): boolean {
    return p.enabled && p.pausedDay !== todayKey && p.kinds[n.kind];
}
