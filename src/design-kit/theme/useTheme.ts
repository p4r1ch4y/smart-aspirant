'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import {
    THEME_KEY,
    applyTheme,
    parseTheme,
    resolveMode,
    serializeTheme,
    type Accent,
    type ThemeMode,
} from './themeCore';

const DARK_QUERY = '(prefers-color-scheme: dark)';
const listeners = new Set<() => void>();

function readRaw(): string | null {
    try {
        return localStorage.getItem(THEME_KEY);
    } catch {
        return null;
    }
}

function systemDark(): boolean {
    return window.matchMedia(DARK_QUERY).matches;
}

function applyCurrent(): void {
    applyTheme(parseTheme(readRaw()), systemDark());
}

function subscribeStore(cb: () => void): () => void {
    listeners.add(cb);
    const onStorage = (e: StorageEvent) => {
        if (e.key === THEME_KEY || e.key === null) {
            applyCurrent();
            cb();
        }
    };
    window.addEventListener('storage', onStorage);
    return () => {
        listeners.delete(cb);
        window.removeEventListener('storage', onStorage);
    };
}

function subscribeSystem(cb: () => void): () => void {
    const mq = window.matchMedia(DARK_QUERY);
    const onChange = () => {
        applyCurrent();
        cb();
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
}

function write(patch: Partial<{ mode: ThemeMode; accent: Accent }>): void {
    const next = { ...parseTheme(readRaw()), ...patch };
    try {
        localStorage.setItem(THEME_KEY, serializeTheme(next));
    } catch {
        // storage blocked: the choice still applies for this session
    }
    applyTheme(next, systemDark());
    listeners.forEach((l) => l());
}

export interface UseTheme {
    mode: ThemeMode;
    accent: Accent;
    /** The mode actually shown (system is resolved). */
    resolved: 'light' | 'dark';
    setMode: (mode: ThemeMode) => void;
    setAccent: (accent: Accent) => void;
}

export function useTheme(): UseTheme {
    const raw = useSyncExternalStore(subscribeStore, readRaw, () => null);
    const isDark = useSyncExternalStore(subscribeSystem, systemDark, () => false);
    const state = useMemo(() => parseTheme(raw), [raw]);
    const setMode = useCallback((mode: ThemeMode) => write({ mode }), []);
    const setAccent = useCallback((accent: Accent) => write({ accent }), []);
    return {
        mode: state.mode,
        accent: state.accent,
        resolved: resolveMode(state.mode, isDark),
        setMode,
        setAccent,
    };
}
