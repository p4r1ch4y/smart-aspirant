// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
    clearGeminiKey, getGeminiKey, getKeyPersistence, maskKey, normalizeGeminiKey, setGeminiKey,
} from '@/services/ai/keyStore';
import { saveState } from '@/utils/storage';
import { AppState } from '@/types/tracker';

const KEY = 'AIzaSyTEST-not-a-real-key-0123456789abcd';

beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
});

describe('Gemini key store', () => {
    it('remembers the key on this device', () => {
        expect(setGeminiKey(KEY, 'device')).toBe(true);
        expect(getGeminiKey()).toBe(KEY);
        expect(getKeyPersistence()).toBe('device');
        expect(sessionStorage.length).toBe(0);
    });

    it('keeps a session-only key out of localStorage', () => {
        setGeminiKey(KEY, 'session');
        expect(getKeyPersistence()).toBe('session');
        expect(JSON.stringify({ ...localStorage })).not.toContain(KEY);
    });

    it('keeps exactly one copy when switching persistence', () => {
        setGeminiKey(KEY, 'device');
        setGeminiKey(KEY, 'session');
        expect(localStorage.length).toBe(0);
        expect(getKeyPersistence()).toBe('session');
    });

    it('deletes the key everywhere', () => {
        setGeminiKey(KEY, 'device');
        clearGeminiKey();
        expect(getGeminiKey()).toBeNull();
        expect(localStorage.length + sessionStorage.length).toBe(0);
    });

    it('rejects input that cannot be a key', () => {
        expect(normalizeGeminiKey('short')).toBeNull();
        expect(normalizeGeminiKey('has a space in the middle of it 12345')).toBeNull();
        expect(normalizeGeminiKey(`  ${KEY}\n`)).toBe(KEY);
        expect(setGeminiKey('short', 'device')).toBe(false);
    });

    it('masks all but the last 4 characters', () => {
        expect(maskKey(KEY)).toBe('••••••••abcd');
    });

    it('never writes the key into the saved app state (the data used for export and sync)', () => {
        setGeminiKey(KEY, 'device');
        const state: AppState = {
            view: 'DASHBOARD', userProfile: null, roadmap: [], currentDayPlan: null,
            history: [], backlog: [], activeTaskId: null, videoCourses: [], videoNotes: [],
        };
        saveState(state);
        const saved = localStorage.getItem('gemini_adaptive_planner_v1');
        expect(saved).not.toBeNull();
        expect(saved).not.toContain(KEY);
    });
});
