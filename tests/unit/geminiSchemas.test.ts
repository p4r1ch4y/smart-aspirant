import { describe, expect, it } from 'vitest';
import {
    clampInt,
    parseCourseAnalysis,
    parseGeneratedTasks,
    parseJsonText,
    parseParsedTask,
    parseRecalibration,
    parseResources,
    parseRoadmap,
    AiRequestError,
    MODEL_CANDIDATES,
    thinkingConfigFor,
    friendlyAiMessage,
} from '@/services/geminiService';

describe('clampInt', () => {
    it('clamps and rounds', () => {
        expect(clampInt(1, 5, 240, 30)).toBe(5);
        expect(clampInt(9999, 5, 240, 30)).toBe(240);
        expect(clampInt(12.6, 5, 240, 30)).toBe(13);
        expect(clampInt('45', 5, 240, 30)).toBe(45);
    });
    it('uses the fallback for non-numbers', () => {
        expect(clampInt('abc', 5, 240, 30)).toBe(30);
        expect(clampInt(null, 5, 240, 30)).toBe(30);
        expect(clampInt(NaN, 5, 240, 30)).toBe(30);
    });
});

describe('parseGeneratedTasks', () => {
    it('clamps duration, caps lengths and defaults a bad type', () => {
        const [t] = parseGeneratedTasks([
            { title: 'x'.repeat(500), description: 'd'.repeat(2000), durationMinutes: 9999, type: 'WEIRD', subject: 'S', topic: 'T' },
        ]);
        expect(t.title).toHaveLength(120);
        expect(t.description).toHaveLength(600);
        expect(t.durationMinutes).toBe(240);
        expect(t.type).toBe('CORE');
    });

    it('drops invalid items instead of failing the whole list', () => {
        const out = parseGeneratedTasks([
            { title: 'ok', durationMinutes: 2, type: 'REVIEW', subject: 'S', topic: 'T' },
            { title: '   ' },
            null,
            'text',
            { durationMinutes: 30 },
        ]);
        expect(out).toHaveLength(1);
        expect(out[0].durationMinutes).toBe(5);
    });

    it('removes dependency indices that point outside the list', () => {
        const out = parseGeneratedTasks([
            { title: 'a', subject: 'S', topic: 'T' },
            { title: 'b', subject: 'S', topic: 'T', dependencyIndices: [0, 7, -1] },
        ]);
        expect(out[1].dependencyIndices).toEqual([0]);
    });

    it('returns an empty list for non-arrays', () => {
        expect(parseGeneratedTasks({})).toEqual([]);
        expect(parseGeneratedTasks(undefined)).toEqual([]);
    });
});

describe('other parsers', () => {
    it('parseRecalibration tolerates a missing reasoning', () => {
        const r = parseRecalibration({ tasks: [{ title: 'a', subject: 'S', topic: 'T' }] });
        expect(r.reasoning).toBe('');
        expect(r.tasks).toHaveLength(1);
        expect(parseRecalibration('nope').tasks).toEqual([]);
    });

    it('parseRoadmap drops items without subject or topic', () => {
        const out = parseRoadmap([
            { week: 1, subject: 'A', topic: 'B', description: 'c' },
            { week: 2, subject: '', topic: 'B', description: 'c' },
            { week: 'x', subject: 'A', topic: 'B' },
        ]);
        expect(out).toHaveLength(2);
        expect(out[1].week).toBe(1);
    });

    it('parseResources keeps valid items and defaults unknown types', () => {
        const out = parseResources([{ title: 'a', type: 'PODCAST', summary: 's' }, { type: 'VIDEO' }]);
        expect(out).toEqual([{ title: 'a', type: 'ARTICLE', summary: 's' }]);
    });

    it('parseCourseAnalysis rejects empty results and defaults the score', () => {
        expect(parseCourseAnalysis({})).toBeNull();
        expect(parseCourseAnalysis('x')).toBeNull();
        const a = parseCourseAnalysis({ description: 'd', keyTopics: ['a', 3, ''], importanceScore: 'MEGA' });
        expect(a?.keyTopics).toEqual(['a']);
        expect(a?.importanceScore).toBe('MEDIUM');
    });

    it('parseParsedTask needs a title and clamps duration', () => {
        expect(parseParsedTask({ subject: 'S' })).toBeNull();
        expect(parseParsedTask({ title: 't', durationMinutes: 1000 })?.durationMinutes).toBe(240);
    });
});

describe('parseJsonText and messages', () => {
    it('throws a friendly AiRequestError on empty or invalid JSON', () => {
        expect(() => parseJsonText('')).toThrow(AiRequestError);
        expect(() => parseJsonText('{oops')).toThrow(AiRequestError);
        expect(parseJsonText('[1]')).toEqual([1]);
    });

    it('maps statuses to friendly messages without echoing SDK text', () => {
        const msg = friendlyAiMessage(Object.assign(new Error('key=AIza-secret in url'), { status: 429 }));
        expect(msg).not.toContain('AIza');
        expect(msg.toLowerCase()).toContain('limit');
        expect(friendlyAiMessage(Object.assign(new Error('x'), { name: 'TimeoutError' }))).toContain('too long');
    });
});

describe('model list and thinking config (FEAT-002, 2026-12-06)', () => {
    it('does not list the removed models', () => {
        expect(MODEL_CANDIDATES).not.toContain('gemini-2.5-flash');
        expect(MODEL_CANDIDATES).not.toContain('gemini-3.8-flash');
        expect(MODEL_CANDIDATES[0]).toBe('gemini-3.1-flash-lite');
    });
    it('uses thinkingLevel for Gemini 3 ids and thinkingBudget for 2.x', () => {
        expect(thinkingConfigFor('gemini-3.1-flash-lite', 'off')).toEqual({ thinkingLevel: 'MINIMAL' });
        expect(thinkingConfigFor('gemini-3-flash-preview', 'low')).toEqual({ thinkingLevel: 'LOW' });
        expect(thinkingConfigFor('gemini-2.0-flash', 'off')).toEqual({ thinkingBudget: 0 });
    });
    it('breaks dependency cycles and self references in generated tasks', () => {
        const out = parseGeneratedTasks([
            { title: 'a', subject: 'S', topic: 'T', dependencyIndices: [1, 0] },
            { title: 'b', subject: 'S', topic: 'T', dependencyIndices: [0] },
        ]);
        expect(out[0].dependencyIndices).toEqual([1]);
        expect(out[1].dependencyIndices).toBeUndefined();
    });
});
