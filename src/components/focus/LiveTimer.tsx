'use client';

import { useEffect, useRef } from 'react';
import { useToast } from '@/design-kit/ui';
import { useNow } from './hooks';
import { displaySeconds, formatClock, isPaused, remainingMs, ringFraction, type TimerState } from './timer';
import { TimerRing } from './TimerRing';

const TITLE_SEP = ' | ';

/** Mirrors the running timer into document.title, at most once per second. No sound. */
function useTimerTitle(timer: TimerState | null, running: boolean) {
    useEffect(() => {
        if (!timer || !running) return;
        const original = document.title;
        const update = () => {
            const now = Date.now();
            const next = remainingMs(timer, now) === 0
                ? 'Time is up - Focus'
                : `${formatClock(displaySeconds(timer, now))} - Focus${TITLE_SEP}${original}`;
            if (document.title !== next) document.title = next;
        };
        update();
        const id = setInterval(update, 1000);
        return () => {
            clearInterval(id);
            document.title = original;
        };
    }, [timer, running]);
}

export interface LiveTimerProps {
    timer: TimerState | null;
    /** Idle clock text length in seconds, shown before a timer starts. */
    idleSeconds: number;
}

/** Owns the ticking clock so the rest of the Focus screen does not re-render twice a second. */
export function LiveTimer({ timer, idleSeconds }: LiveTimerProps) {
    const toast = useToast();
    const paused = timer ? isPaused(timer) : false;
    const running = timer !== null && !paused;
    const now = useNow(running ? 500 : null);
    const alertedFor = useRef<number | null>(null);
    useTimerTitle(timer, running);

    const timeUp = timer ? remainingMs(timer, now) === 0 : false;
    useEffect(() => {
        if (timer && timeUp && alertedFor.current !== timer.startedAt) {
            alertedFor.current = timer.startedAt;
            toast.show('Time is up. Finish to log your session, or keep going.', 'info');
        }
    }, [timer, timeUp, toast]);

    const clock = timer ? formatClock(displaySeconds(timer, now)) : formatClock(idleSeconds);
    const caption = !timer ? 'Ready' : paused ? 'Paused' : timeUp ? 'Time is up' : timer.mode === 'countdown' ? 'Remaining' : 'Elapsed';

    return <TimerRing clock={clock} caption={caption} fraction={timer ? ringFraction(timer, now) : 1} />;
}
