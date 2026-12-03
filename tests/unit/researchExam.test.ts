import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toLocalDateKey } from '@/utils/date';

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

import { researchExamPackWithAi } from '@/services/geminiService';
import { AiKeyMissingError, getGeminiKey } from '@/services/ai/keyStore';

const today = toLocalDateKey();
const future = `${Number(today.slice(0, 4)) + 1}-06-15`;

function rawExam(overrides: Record<string, unknown> = {}) {
    return {
        fullName: 'Rajasthan Administrative Service Prelims',
        shortName: 'RAS Prelims',
        body: 'RPSC',
        officialSite: 'https://rpsc.rajasthan.gov.in',
        upcomingDate: future,
        stages: [
            {
                name: 'Prelims',
                shortName: 'Prelims',
                papers: [
                    {
                        name: 'General Studies',
                        marks: 200,
                        durationMin: 120,
                        questions: 100,
                        negativeMarking: '1/3',
                        qualifying: false,
                        mode: 'objective',
                        subjects: [
                            { name: 'History', topics: [{ name: 'Mewar', subtopics: ['Rana Kumbha'] }] },
                            { name: 'Polity', topics: [{ name: 'Constitution', subtopics: [] }] },
                        ],
                    },
                ],
            },
        ],
        ...overrides,
    };
}

const grounded = (json: unknown, chunks: Array<{ uri?: string; title?: string }> = []) => ({
    text: 'Here you go:\n```json\n' + JSON.stringify(json) + '\n```\nHope that helps.',
    candidates: [{ groundingMetadata: { groundingChunks: chunks.map(web => ({ web })) } }],
});

beforeEach(() => {
    generateContent.mockReset();
    vi.mocked(getGeminiKey).mockReturnValue('test-key-0123456789-abcdefghij');
});

describe('researchExamPackWithAi', () => {
    it('parses a grounded response and keeps de-duplicated, capped web sources', async () => {
        const chunks = Array.from({ length: 9 }, (_, i) => ({ uri: `https://site${i % 8}.example/page`, title: `Site ${i}` }));
        generateContent.mockResolvedValueOnce(grounded(rawExam(), [...chunks, { uri: 'javascript:alert(1)', title: 'bad' }]));
        const res = await researchExamPackWithAi('custom-abc', 'RAS Prelims');
        expect(res.usedWebSearch).toBe(true);
        expect(res.suggestedDate).toBe(future);
        expect(res.pack.id).toBe('custom-abc');
        expect(res.pack.origin).toBe('researched');
        expect(res.pack.stages[0].papers[0].subjects.map(s => s.name)).toEqual(['History', 'Polity']);
        expect(res.pack.sources.length).toBeLessThanOrEqual(6);
        expect(new Set(res.pack.sources.map(s => s.url)).size).toBe(res.pack.sources.length);
        expect(res.pack.sources.every(s => /^https?:/.test(s.url))).toBe(true);
        expect(generateContent.mock.calls[0][0].config.tools).toEqual([{ googleSearch: {} }]);
    });

    it('sanitises invalid model output instead of failing validation', async () => {
        const messy = rawExam({
            officialSite: 'javascript:alert(1)',
            upcomingDate: '2001-01-01',
            stages: [{
                name: 'Stage',
                shortName: 'A very long tab label that exceeds sixteen',
                papers: [{
                    name: 'Paper', marks: -5, durationMin: 0, questions: 2.5, negativeMarking: '  ',
                    mode: 'bogus', subjects: [
                        { name: 'Same', topics: [{ name: 'Intro' }, { name: 'Intro' }, { name: '   ' }] },
                        { name: 'Same', topics: [{ name: 'X', subtopics: Array.from({ length: 30 }, (_, i) => `s${i}`) }] },
                    ],
                }],
            }],
        });
        generateContent.mockResolvedValueOnce(grounded(messy));
        const { pack, suggestedDate } = await researchExamPackWithAi('custom-abc', 'X');
        const paper = pack.stages[0].papers[0];
        expect(pack.officialSite).toBeNull();
        expect(suggestedDate).toBeNull();
        expect(pack.stages[0].shortName).toHaveLength(16);
        expect([paper.marks, paper.durationMin, paper.questions, paper.negativeMarking]).toEqual([null, null, null, null]);
        expect(paper.mode).toBe('other');
        expect(paper.subjects.map(s => s.id)).toEqual(['same', 'same-2']);
        expect(paper.subjects[0].topics.map(t => t.id)).toEqual(['intro', 'intro-2']);
        expect(paper.subjects[1].topics[0].subtopics).toHaveLength(10);
    });

    it('gives same-named topics in different subjects distinct ids so progress is not shared', async () => {
        const dup = (name: string) => ({ name, topics: [{ name: 'Introduction', subtopics: [] }] });
        generateContent.mockResolvedValueOnce(grounded(rawExam({
            stages: [{ name: 'Prelims', papers: [{ name: 'GS', subjects: [dup('History'), dup('Polity')] }] }],
        })));
        const { pack } = await researchExamPackWithAi('custom-abc', 'X');
        const ids = pack.stages.flatMap(s => s.papers.flatMap(p => p.subjects.flatMap(su => su.topics.map(t => t.id))));
        expect(ids).toHaveLength(2);
        expect(new Set(ids).size).toBe(2);
    });

    it('falls back to schema JSON when grounding throws, and reports it was not web-grounded', async () => {
        generateContent
            .mockRejectedValueOnce(new Error('Search grounding is not supported for this model'))
            .mockRejectedValueOnce(new Error('not supported'))
            .mockRejectedValueOnce(new Error('not supported'))
            .mockRejectedValueOnce(new Error('not supported'))
            .mockResolvedValueOnce({ text: JSON.stringify(rawExam()) });
        const res = await researchExamPackWithAi('custom-abc', 'RAS Prelims');
        expect(res.usedWebSearch).toBe(false);
        expect(res.pack.sources).toEqual([]);
        // Nothing was verified against a source, so it must not claim a verification date.
        expect(res.pack.lastVerified).toBeNull();
        const last = generateContent.mock.calls.at(-1)![0];
        expect(last.config.responseMimeType).toBe('application/json');
        expect(last.config.tools).toBeUndefined();
    });

    it('falls back when the grounded reply is not usable JSON or has no stages', async () => {
        generateContent
            .mockResolvedValueOnce({ text: 'Sorry, I could not find that.' })
            .mockResolvedValueOnce({ text: JSON.stringify(rawExam()) });
        const res = await researchExamPackWithAi('custom-abc', 'RAS Prelims');
        expect(res.usedWebSearch).toBe(false);
        expect(res.pack.stages).toHaveLength(1);

        generateContent.mockReset();
        generateContent
            .mockResolvedValueOnce(grounded(rawExam({ stages: [] })))
            .mockResolvedValueOnce({ text: JSON.stringify(rawExam()) });
        expect((await researchExamPackWithAi('custom-abc', 'RAS Prelims')).usedWebSearch).toBe(false);
    });

    it('does not offer an impossible calendar date as the exam date', async () => {
        generateContent.mockResolvedValueOnce(grounded(rawExam({ upcomingDate: `${Number(today.slice(0, 4)) + 1}-02-30` })));
        const { suggestedDate } = await researchExamPackWithAi('custom-abc', 'RAS Prelims');
        expect(suggestedDate).toBeNull();
    });

    it('lets a missing key surface instead of silently retrying', async () => {
        vi.mocked(getGeminiKey).mockReturnValue(null);
        await expect(researchExamPackWithAi('custom-abc', 'X')).rejects.toBeInstanceOf(AiKeyMissingError);
        expect(generateContent).not.toHaveBeenCalled();
    });

    it('does not retry other models after an invalid-key error, but does retry transient errors', async () => {
        generateContent.mockRejectedValue(new Error('API key not valid. Please pass a valid API key.'));
        await expect(researchExamPackWithAi('custom-abc', 'X')).rejects.toThrow(/Google rejected the request/);
        // one grounded attempt + one schema attempt, each stopping at the first model
        expect(generateContent).toHaveBeenCalledTimes(2);

        generateContent.mockReset();
        generateContent
            .mockRejectedValueOnce(new Error('503 This model is currently experiencing high demand'))
            .mockResolvedValueOnce(grounded(rawExam()));
        expect((await researchExamPackWithAi('custom-abc', 'X')).usedWebSearch).toBe(true);
        expect(generateContent.mock.calls[0][0].model).not.toBe(generateContent.mock.calls[1][0].model);
    });

    it('gives a readable error instead of a JSON SyntaxError when the fallback reply is malformed', async () => {
        generateContent
            .mockResolvedValueOnce({ text: 'nope' })
            .mockResolvedValueOnce({ text: '{"stages": [' });
        await expect(researchExamPackWithAi('custom-abc', 'X')).rejects.toThrow(/syllabus/i);
    });

    it('sends the reason, notes and previous AI draft when revising an incomplete syllabus', async () => {
        generateContent.mockResolvedValueOnce(grounded(rawExam()));
        const previous = await researchExamPackWithAi('custom-abc', 'RAS Prelims');
        generateContent.mockResolvedValueOnce(grounded(rawExam({ body: 'Rajasthan Public Service Commission' })));
        const revised = await researchExamPackWithAi('custom-abc', 'RAS Prelims', {
            feedback: { issue: 'Incomplete syllabus', notes: 'Include the Rajasthan history paper.' },
            previous,
        });
        const prompt = generateContent.mock.calls[1][0].contents;
        expect(prompt).toContain('Incomplete syllabus');
        expect(prompt).toContain('Include the Rajasthan history paper.');
        expect(prompt).toContain('Mewar');
        expect(revised.pack.body).toBe('Rajasthan Public Service Commission');
    });

    it('does not retry or fall back if an in-flight research request is cancelled', async () => {
        const controller = new AbortController();
        generateContent.mockImplementationOnce(async () => {
            controller.abort();
            throw new Error('temporarily unavailable');
        });
        await expect(researchExamPackWithAi('custom-abc', 'X', { signal: controller.signal }))
            .rejects.toMatchObject({ name: 'AbortError' });
        expect(generateContent).toHaveBeenCalledTimes(1);
    });
});
