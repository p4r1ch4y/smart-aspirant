import { describe, expect, it } from 'vitest';
import {
    buildGeminiPrompt, buildNotebookPack, buildTopicContext, focusHref, notebookFileName, paperFacts,
} from '@/components/handoff/prompt';
import { ExamPackSchema } from '@/domain/exam/schema';
import { flattenTopics } from '@/domain/exam/selectors';

const pack = ExamPackSchema.parse({
    schemaVersion: 1,
    id: 'demo-exam',
    name: 'Demo Services Examination',
    shortName: 'Demo',
    body: 'Demo Commission',
    family: 'custom',
    officialSite: 'https://example.org/',
    lastVerified: null,
    origin: 'custom',
    sources: [{ url: 'https://example.org/notice.pdf', title: 'Notice 1', accessed: '2026-01-01' }],
    stages: [{
        id: 'prelims',
        name: 'Prelims',
        papers: [{
            id: 'gs-1', name: 'General Studies I', marks: 200, durationMin: null, questions: 100,
            negativeMarking: null, qualifying: true,
            subjects: [{ id: 'polity', name: 'Polity', topics: [
                { id: 'rights', name: 'Fundamental Rights', tags: [], subtopics: ['Articles 12-35', 'Writs'] },
                { id: 'bare', name: 'Bare topic', tags: [], subtopics: [] },
            ] }],
        }],
    }],
});

describe('buildGeminiPrompt', () => {
    it('names exam, paper, topic and subtopics and asks for Guided Learning', () => {
        const ctx = buildTopicContext(pack, flattenTopics(pack)[0]);
        const p = buildGeminiPrompt(ctx);
        expect(p).toBe(
            'I am preparing for Demo Services Examination (General Studies I). ' +
            'Teach me Fundamental Rights (Articles 12-35; Writs) using Guided Learning: ask me what I already know first, ' +
            'explain step by step, then quiz me with 3 exam-style questions.',
        );
    });
    it('omits the parentheses when there are no subtopics', () => {
        const ctx = buildTopicContext(pack, flattenTopics(pack)[1]);
        expect(buildGeminiPrompt(ctx)).toContain('Teach me Bare topic using Guided Learning');
    });
});

describe('paperFacts', () => {
    it('prints Not stated for null facts', () => {
        const facts = Object.fromEntries(paperFacts(pack.stages[0].papers[0]).map(f => [f.label, f.value]));
        expect(facts['Marks']).toBe('200');
        expect(facts['Duration']).toBe('Not stated');
        expect(facts['Negative marking']).toBe('Not stated');
        expect(facts['Qualifying only']).toBe('Yes');
    });
    it('is empty without a paper', () => {
        expect(paperFacts(null)).toEqual([]);
    });
});

describe('buildNotebookPack', () => {
    const md = buildNotebookPack(buildTopicContext(pack, flattenTopics(pack)[0]), '2026-11-15');
    it('has topic, subtopics, pattern facts and source links', () => {
        expect(md).toContain('# Fundamental Rights');
        expect(md).toContain('- Writs');
        expect(md).toContain('- Marks: 200');
        expect(md).toContain('- Duration: Not stated');
        expect(md).toContain('[Notice 1](https://example.org/notice.pdf)');
        expect(md).toContain('https://example.org/');
        expect(md).toContain('2026-11-15');
    });
    it('says so when there are no subtopics', () => {
        const bare = buildNotebookPack(buildTopicContext(pack, flattenTopics(pack)[1]), '2026-11-15');
        expect(bare).toContain('does not list subtopics');
    });
    it('contains no dash punctuation other than hyphens', () => {
        expect(md).not.toMatch(/[\u2013\u2014]/);
    });
});

describe('notebookFileName', () => {
    it('builds <exam>-<topic>.md with safe characters', () => {
        expect(notebookFileName('upsc-cse', 'Fundamental Rights (Part III)')).toBe('upsc-cse-fundamental-rights-part-iii.md');
    });
    it('falls back for empty slugs and caps length', () => {
        expect(notebookFileName('x', '???')).toBe('x-topic.md');
        expect(notebookFileName('x', 'a'.repeat(200)).length).toBeLessThanOrEqual(70);
    });
});

describe('focusHref', () => {
    it('encodes both ids', () => {
        expect(focusHref('upsc-cse', 'a b')).toBe('/tracker?exam=upsc-cse&topic=a+b');
    });
});
