import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BACKUP_KEY, loadState, salvageState, validateState } from '@/utils/storage';
import { describeStateProblem } from '@/types/trackerSchema';

const task = (over: Record<string, unknown> = {}) => ({
    id: 't1',
    title: 'Read chapter 1',
    description: '',
    durationMinutes: 30,
    status: 'PENDING',
    type: 'CORE',
    subject: 'History',
    topic: 'Mughals',
    ...over,
});

const validState = (over: Record<string, unknown> = {}) => ({
    view: 'DASHBOARD',
    userProfile: {
        name: 'Asha',
        mainGoal: 'Pass the exam',
        courses: [],
        availabilityHours: 4,
        experienceLevel: 'BEGINNER',
        xp: 10,
        streak: 1,
        customHabits: [],
    },
    roadmap: [{ id: 'w1', week: 1, subject: 'History', topic: 'Mughals', description: '', status: 'ACTIVE' }],
    currentDayPlan: { id: '2026-01-02', date: '2026-01-02T05:00:00.000Z', tasks: [task()] },
    history: [{ id: '2026-01-01', date: '2026-01-01T05:00:00.000Z', tasks: [task({ status: 'COMPLETED' })] }],
    backlog: [],
    activeTaskId: null,
    videoCourses: [],
    videoNotes: [],
    ...over,
});

describe('validateState', () => {
    it('accepts a valid state', () => {
        expect(validateState(validState())).toBe(true);
        expect(describeStateProblem(validState())).toBeNull();
    });

    it('accepts older saves without video fields or habits', () => {
        const old = validState();
        delete (old as Record<string, unknown>).videoCourses;
        delete (old as Record<string, unknown>).videoNotes;
        expect(validateState(old)).toBe(true);
    });

    it('rejects null tasks inside a history day', () => {
        const bad = validState({ history: [{ id: 'x', date: '2026-01-01', tasks: null }] });
        expect(validateState(bad)).toBe(false);
        expect(describeStateProblem(bad)).toContain('history');
    });

    it('rejects wrong types and bad enums', () => {
        expect(validateState(validState({ backlog: [task({ durationMinutes: '30' })] }))).toBe(false);
        expect(validateState(validState({ backlog: [task({ status: 'DONE' })] }))).toBe(false);
        expect(validateState(validState({ view: 'NOPE' }))).toBe(false);
        expect(validateState(validState({ history: 'none' }))).toBe(false);
    });

    it('rejects non-objects and missing keys', () => {
        expect(validateState(null)).toBe(false);
        expect(validateState('text')).toBe(false);
        expect(validateState({ userProfile: null })).toBe(false);
    });
});

describe('loadState', () => {
    const store = new Map<string, string>();
    beforeEach(() => {
        store.clear();
        vi.stubGlobal('window', {});
        vi.stubGlobal('localStorage', {
            getItem: (k: string) => store.get(k) ?? null,
            setItem: (k: string, v: string) => void store.set(k, v),
            removeItem: (k: string) => void store.delete(k),
        });
    });

    const KEY = 'gemini_adaptive_planner_v1';

    it('returns null when nothing is saved', () => {
        expect(loadState()).toBeNull();
    });

    it('returns null for corrupt JSON without throwing', () => {
        store.set(KEY, '{not json');
        expect(loadState()).toBeNull();
    });

    it('repairs a save that fails validation instead of discarding it, and keeps the original', () => {
        const raw = JSON.stringify(validState({ history: [{ id: 'x', date: 'y', tasks: null }] }));
        store.set(KEY, raw);
        const loaded = loadState();
        expect(loaded?.view).toBe('DASHBOARD');
        expect(loaded?.history).toEqual([{ id: 'x', date: 'y', tasks: [] }]);
        expect(store.get(BACKUP_KEY)).toBe(raw);
    });

    it('keeps the user profile and valid items from an older save with missing fields', () => {
        const old = validState() as Record<string, unknown>;
        delete old.activeTaskId;
        const profile = { ...(old.userProfile as Record<string, unknown>) };
        delete profile.xp;
        old.userProfile = profile;
        old.backlog = [null, { bad: true }, ...((old.backlog as unknown[]) ?? [])];
        store.set(KEY, JSON.stringify(old));
        const loaded = loadState();
        expect(loaded?.userProfile?.name).toBe(profile.name);
        expect(loaded?.userProfile?.xp).toBe(0);
        expect(loaded?.activeTaskId).toBeNull();
        expect(loaded?.backlog.every(t => typeof t.id === 'string')).toBe(true);
    });

    it('never overwrites an existing backup', () => {
        store.set(BACKUP_KEY, 'first');
        store.set(KEY, '{not json');
        loadState();
        expect(store.get(BACKUP_KEY)).toBe('first');
    });

    it('salvageState ignores data that is not a planner save', () => {
        expect(salvageState(null)).toBeNull();
        expect(salvageState({ foo: 1 })).toBeNull();
        expect(salvageState([])).toBeNull();
    });

    it('returns a valid saved state', () => {
        store.set(KEY, JSON.stringify(validState()));
        expect(loadState()?.view).toBe('DASHBOARD');
    });
});
