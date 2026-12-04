'use client';

import { useEffect, useState } from 'react';

/**
 * Current time in ms, refreshed every `intervalMs`. Pass null to stop ticking. Skips updates while the
 * tab is hidden and resyncs the moment it becomes visible again.
 */
export function useNow(intervalMs: number | null): number {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        if (intervalMs === null) return;
        const tick = () => {
            if (!document.hidden) setNow(Date.now());
        };
        const id = setInterval(tick, intervalMs);
        document.addEventListener('visibilitychange', tick);
        return () => {
            clearInterval(id);
            document.removeEventListener('visibilitychange', tick);
        };
    }, [intervalMs]);
    return now;
}

/** Keeps the screen awake while `active`, where the Screen Wake Lock API exists. Re-acquires after tab switches. */
export function useWakeLock(active: boolean): void {
    useEffect(() => {
        if (!active || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
        let sentinel: WakeLockSentinel | null = null;
        let cancelled = false;
        const acquire = async () => {
            try {
                const s = await navigator.wakeLock.request('screen');
                if (cancelled) void s.release().catch(() => {});
                else sentinel = s;
            } catch {
                // denied (battery saver, hidden tab): the timer still works
            }
        };
        const onVisible = () => {
            if (document.visibilityState === 'visible' && (!sentinel || sentinel.released)) void acquire();
        };
        void acquire();
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            cancelled = true;
            document.removeEventListener('visibilitychange', onVisible);
            void sentinel?.release().catch(() => {});
        };
    }, [active]);
}
