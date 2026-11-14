'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { TIMER_STORAGE_KEY, parseTimerState, serializeTimer, type TimerState } from './timer';

const listeners = new Set<() => void>();
// Fallback when localStorage is blocked (private mode): keeps the timer alive for this page load.
let memory: string | null = null;

function read(): string | null {
    try {
        return localStorage.getItem(TIMER_STORAGE_KEY);
    } catch {
        return memory;
    }
}

function subscribe(cb: () => void): () => void {
    listeners.add(cb);
    const onStorage = (e: StorageEvent) => {
        if (e.key === TIMER_STORAGE_KEY || e.key === null) cb();
    };
    window.addEventListener('storage', onStorage);
    return () => {
        listeners.delete(cb);
        window.removeEventListener('storage', onStorage);
    };
}

/** Persists the timer (or clears it with null) and notifies this tab. Other tabs get a storage event. */
export function writeTimer(state: TimerState | null): void {
    memory = state ? serializeTimer(state) : null;
    try {
        if (memory === null) localStorage.removeItem(TIMER_STORAGE_KEY);
        else localStorage.setItem(TIMER_STORAGE_KEY, memory);
    } catch {
        // storage blocked: memory copy still drives this page
    }
    listeners.forEach(l => l());
}

export function useTimerState(): TimerState | null {
    const raw = useSyncExternalStore(subscribe, read, () => null);
    return useMemo(() => parseTimerState(raw), [raw]);
}
