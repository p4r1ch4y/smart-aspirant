import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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

import { AI_ATTEMPT_TIMEOUT_MS, AI_TIMEOUT_MS, researchExamPackWithAi, summarizeNotes } from '@/services/geminiService';

type Params = { model: string; config?: { abortSignal?: AbortSignal } };

/** A model that never answers: it only settles when the request is aborted. */
const stall = (params: Params) =>
    new Promise((_, reject) => {
        const signal = params.config?.abortSignal;
        signal?.addEventListener('abort', () => reject(signal.reason), { once: true });
    });

const busy = () => Promise.reject(Object.assign(new Error('503 This model is currently experiencing high demand'), { status: 503 }));

const models = () => generateContent.mock.calls.map(([p]) => (p as Params).model);

beforeEach(() => {
    generateContent.mockReset();
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
});

describe('AI model fallback timeouts', () => {
    it('moves on from a model that stalls instead of spending the whole wait on it', async () => {
        generateContent
            .mockImplementationOnce(busy)
            .mockImplementationOnce(stall)
            .mockResolvedValueOnce({ text: '- point one\n- point two' });

        const result = summarizeNotes('some notes', 'Polity');
        await vi.advanceTimersByTimeAsync(AI_ATTEMPT_TIMEOUT_MS);

        await expect(result).resolves.toBe('- point one\n- point two');
        expect(models()).toEqual(['gemini-3.1-flash-lite', 'gemini-3-flash-preview', 'gemini-flash-latest']);
    });

    it('gives up at the overall limit with a friendly timeout message', async () => {
        generateContent.mockImplementation(stall);

        const result = summarizeNotes('some notes', 'Polity');
        const settled = expect(result).rejects.toThrow('The AI took too long to respond. Please try again.');
        await vi.advanceTimersByTimeAsync(AI_TIMEOUT_MS);
        await settled;

        // Every model that started got its full attempt, and nothing starts after the limit.
        expect(generateContent).toHaveBeenCalledTimes(Math.floor(AI_TIMEOUT_MS / AI_ATTEMPT_TIMEOUT_MS));
        expect(vi.getTimerCount()).toBe(0);
    });

    it('does not try other models after the user cancels', async () => {
        generateContent.mockImplementation(stall);
        const controller = new AbortController();

        const result = researchExamPackWithAi('custom-abc', 'RAS Prelims', { signal: controller.signal });
        const settled = expect(result).rejects.toBeDefined();
        await vi.advanceTimersByTimeAsync(1_000);
        controller.abort();
        await settled;

        expect(generateContent).toHaveBeenCalledTimes(1);
    });

    it('lets slow web research keep one model past the normal per-model limit', async () => {
        let answered = false;
        generateContent.mockImplementationOnce(
            (params: Params) =>
                new Promise((resolve, reject) => {
                    params.config?.abortSignal?.addEventListener('abort', () => reject(params.config?.abortSignal?.reason), { once: true });
                    setTimeout(() => {
                        answered = true;
                        resolve({ text: '{}' });
                    }, AI_ATTEMPT_TIMEOUT_MS + 5_000);
                }),
        );
        generateContent.mockRejectedValue(new Error('stop here'));

        const result = researchExamPackWithAi('custom-abc', 'RAS Prelims').catch(() => null);
        await vi.advanceTimersByTimeAsync(AI_ATTEMPT_TIMEOUT_MS + 5_000);
        await result;

        expect(answered).toBe(true);
        expect(models()[0]).toBe('gemini-3.1-flash-lite');
        expect(models()[1]).toBe('gemini-3.1-flash-lite');
    });

    it('stops after one request on 429 and explains the quota limit', async () => {
        generateContent.mockRejectedValue(Object.assign(new Error('quota'), { status: 429 }));
        await expect(summarizeNotes('some notes', 'Polity')).rejects.toThrow('rate or quota limit');
        expect(generateContent).toHaveBeenCalledTimes(1);
    });

    it('still advances to the next model on 404', async () => {
        generateContent
            .mockRejectedValueOnce(Object.assign(new Error('not found'), { status: 404 }))
            .mockResolvedValueOnce({ text: '- a' });
        await expect(summarizeNotes('some notes', 'Polity')).resolves.toBe('- a');
        expect(models()).toEqual(['gemini-3.1-flash-lite', 'gemini-3-flash-preview']);
    });

    it('retries once on the same model without thinking when thinking is rejected', async () => {
        generateContent
            .mockRejectedValueOnce(Object.assign(new Error('Unsupported thinking level'), { status: 400 }))
            .mockResolvedValueOnce({ text: '{"title":"Polity","durationMinutes":30}' });
        const { parseNaturalLanguageTask } = await import('@/services/geminiService');
        await parseNaturalLanguageTask('polity', 'goal');
        const calls = generateContent.mock.calls.map(([p]) => p as { model: string; config: { thinkingConfig?: unknown } });
        expect(calls).toHaveLength(2);
        expect(calls[0].config.thinkingConfig).toBeDefined();
        expect(calls[1].config.thinkingConfig).toBeUndefined();
        expect(calls[1].model).toBe(calls[0].model);
    });
});
