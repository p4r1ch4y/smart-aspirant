import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = vi.hoisted(() => new Map<string, unknown>());
const generateContent = vi.hoisted(() => vi.fn());
vi.mock('@google/genai', () => ({
    GoogleGenAI: class {
        models = { generateContent };
    },
    Type: { OBJECT: 'OBJECT', ARRAY: 'ARRAY', STRING: 'STRING', NUMBER: 'NUMBER', INTEGER: 'INTEGER', BOOLEAN: 'BOOLEAN' },
}));
vi.mock('@/services/ai/keyStore', async importOriginal => {
    const real = await importOriginal<typeof import('@/services/ai/keyStore')>();
    return { ...real, getGeminiKey: vi.fn(() => 'test-key-0123456789-abcdefghij') };
});
vi.mock('@/db/repo', () => ({
    getSetting: vi.fn(async (k: string, f: unknown) => (store.has(k) ? store.get(k) : f)),
    setSetting: vi.fn(async (k: string, v: unknown) => void store.set(k, v)),
}));

import {
    AI_CACHE_KEY, MAX_PACK_TOPICS, WHY_MAX, aiSuggestPlan, aiWhyNote, parsePlanSuggestion, parsePlannerTask, parseTimetable, parseWhyNote,
} from '@/services/plannerAi';

const ids = new Set(['a', 'b', 'c']);

beforeEach(() => {
    store.clear();
    generateContent.mockReset();
});

describe('parsePlanSuggestion', () => {
    it('drops unknown topic ids, duplicates and wrong types', () => {
        const out = parsePlanSuggestion(
            { items: [{ topicId: 'a', minutes: 30, reason: 'r' }, { topicId: 'zzz', minutes: 30 }, { topicId: 'a', minutes: 5 }, 'x', null, { topicId: 7 }], note: 'n' },
            ids,
        );
        expect(out.items.map(i => i.topicId)).toEqual(['a']);
    });
    it('clamps minutes, caps lengths and item count', () => {
        const out = parsePlanSuggestion(
            { items: [{ topicId: 'a', minutes: 9999, reason: 'x'.repeat(500) }, { topicId: 'b', minutes: 'abc' }, { topicId: 'c', minutes: 1 }], note: 'y'.repeat(900) },
            ids,
            2,
        );
        expect(out.items).toHaveLength(2);
        expect(out.items[0].minutes).toBe(240);
        expect(out.items[0].reason).toHaveLength(160);
        expect(out.items[1].minutes).toBe(30);
        expect(out.note).toHaveLength(200);
    });
    it('returns an empty suggestion for garbage', () => {
        expect(parsePlanSuggestion('nope', ids)).toEqual({ items: [], note: '' });
        expect(parsePlanSuggestion({ items: 'x' }, ids).items).toEqual([]);
    });
});

describe('parseTimetable', () => {
    it('keeps only known topics with valid dates', () => {
        const out = parseTimetable(
            { entries: [{ dateKey: '2026-12-07', topicId: 'a', minutes: 60 }, { dateKey: '2026-02-31', topicId: 'a', minutes: 60 }, { dateKey: '2026-12-08', topicId: 'nope', minutes: 60 }, { dateKey: 'tomorrow', topicId: 'b' }] },
            ids,
        );
        expect(out).toEqual([{ dateKey: '2026-12-07', topicId: 'a', minutes: 60 }]);
    });
    it('caps the number of entries', () => {
        const entries = Array.from({ length: 300 }, () => ({ dateKey: '2026-12-07', topicId: 'a', minutes: 30 }));
        expect(parseTimetable({ entries }, ids)).toHaveLength(100);
    });
});

describe('parseWhyNote and parsePlannerTask', () => {
    it('limits the why note to 200 characters', () => {
        expect(parseWhyNote({ note: 'z'.repeat(1000) })).toHaveLength(WHY_MAX);
        expect(parseWhyNote({ note: 5 })).toBe('');
        expect(parseWhyNote(null)).toBe('');
    });
    it('needs a title and nulls a bad date', () => {
        expect(parsePlannerTask({ title: '  ' })).toBeNull();
        expect(parsePlannerTask({ title: 'Polity', minutes: 45, dateKey: 'soon', subject: '' })).toEqual({ title: 'Polity', minutes: 45, dateKey: null, subject: 'General' });
        expect(parsePlannerTask({ title: 'Polity', dateKey: '2026-12-07' })?.dateKey).toBe('2026-12-07');
    });
});

describe('plannerAi calls', () => {
    const topics = Array.from({ length: 200 }, (_, i) => ({ id: `t${i}`, name: `Topic ${i}`, subject: 'S' }));
    const input = { topics, dailyMinutes: 120, daysToExam: 30, energy: 'normal' as const };

    it('sends at most MAX_PACK_TOPICS topics and drops ids outside what was sent', async () => {
        generateContent.mockResolvedValue({ text: JSON.stringify({ items: [{ topicId: 't1', minutes: 30, reason: 'r' }, { topicId: 't150', minutes: 30, reason: 'r' }], note: 'ok' }) });
        const out = await aiSuggestPlan(input);
        const sent = generateContent.mock.calls[0][0].contents as string;
        expect(sent.match(/"id":/g)).toHaveLength(MAX_PACK_TOPICS);
        expect(out.items.map(i => i.topicId)).toEqual(['t1']);
    });

    it('serves a repeat call from the cache without a second request', async () => {
        generateContent.mockResolvedValue({ text: JSON.stringify({ items: [], note: 'ok' }) });
        await aiSuggestPlan(input);
        await aiSuggestPlan(input);
        expect(generateContent).toHaveBeenCalledTimes(1);
        expect(Object.keys(store.get(AI_CACHE_KEY) as object)).toEqual(['plan']);
    });

    it('asks again when the input changes', async () => {
        generateContent.mockResolvedValue({ text: JSON.stringify({ note: 'Because.' }) });
        await aiWhyNote({ topic: 'A', kind: 'review', daysSince: 2 });
        await aiWhyNote({ topic: 'B', kind: 'review', daysSince: 2 });
        expect(generateContent).toHaveBeenCalledTimes(2);
    });

    it('does not cache a failed call', async () => {
        generateContent.mockRejectedValue(Object.assign(new Error('quota'), { status: 429 }));
        await expect(aiWhyNote({ topic: 'A', kind: 'new', daysSince: null })).rejects.toThrow();
        expect(store.has(AI_CACHE_KEY)).toBe(false);
        expect(generateContent).toHaveBeenCalledTimes(1);
    });
});
