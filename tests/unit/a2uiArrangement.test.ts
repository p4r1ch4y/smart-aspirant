import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appCatalog, APP_CATALOG_ID, checkMessages } from '@/a2ui';
import {
    ARRANGEABLE_SECTIONS, ARRANGEMENT_SYSTEM_INSTRUCTION, DEFAULT_TOOLKIT_IDS, TOOLKIT_CANDIDATES,
    arrangementUserContent, readStoredArrangement, sanitizeArrangement, type UsageSummary,
} from '@/a2ui/surfaces/arrangement';
import { homeComponents, homeLayoutKey, toolkitTiles, type HomeInput } from '@/a2ui/surfaces/home';

// SDK stub: records what each generateContent call received and returns a scripted reply.
const calls: Array<{ contents: unknown; config: Record<string, unknown> }> = [];
let reply: (req: { config: Record<string, unknown> }) => Promise<{ text: string }> = async () => ({ text: '{}' });
vi.mock('@google/genai', () => ({
    GoogleGenAI: class {
        models = {
            generateContent: async (req: { contents: unknown; config: Record<string, unknown> }) => {
                calls.push({ contents: req.contents, config: req.config });
                return reply(req);
            },
        };
    },
}));
vi.mock('@/services/ai/keyStore', async (orig) => ({
    ...(await orig<typeof import('@/services/ai/keyStore')>()),
    getGeminiKey: () => 'AIza-test-key-not-real',
}));

const SUMMARY: UsageSummary = {
    hasExam: true, daysToExam: 168, minutesToday: 0, streakDays: 0, reviewsDue: true, topicInProgress: false,
    pinnedLinks: 2, videoCoursesInProgress: 1, talksWatched: 3, hasPlanToday: false,
};

const GOOD = { sections: ['sec_today', 'sec_res', 'about'], toolkit: ['focus', 'syllabus', 'videos', 'saved'] };

beforeEach(() => {
    calls.length = 0;
});

describe('sanitizeArrangement', () => {
    it('accepts four known, different toolkit features and fills missing sections', () => {
        expect(sanitizeArrangement(GOOD)).toEqual(GOOD);
        expect(sanitizeArrangement({ sections: ['about'], toolkit: GOOD.toolkit })?.sections).toEqual(['about', 'sec_res', 'sec_today']);
    });

    it('drops unknown ids and duplicates; refuses a toolkit that is not four real features', () => {
        expect(sanitizeArrangement({ sections: ['root', 'sec_res', 'sec_res'], toolkit: [...GOOD.toolkit, 'extra'] }))
            .toEqual({ sections: ['sec_res', 'sec_today', 'about'], toolkit: GOOD.toolkit });
        expect(sanitizeArrangement({ sections: [], toolkit: ['focus', 'focus', 'videos', 'saved'] })).toBeNull();
        expect(sanitizeArrangement({ sections: [], toolkit: ['focus', 'admin-panel', 'videos', 'saved'] })).toBeNull();
        expect(sanitizeArrangement({ sections: [], toolkit: ['intro', 'syllabus', 'videos', 'saved'] })).toBeNull();
        for (const bad of [null, 'text', [], { toolkit: 'focus' }]) expect(sanitizeArrangement(bad)).toBeNull();
    });

    it('re-checks what is read back from storage', () => {
        expect(readStoredArrangement({ ...GOOD, createdAt: 1, model: 'gemini-x' })).toMatchObject(GOOD);
        expect(readStoredArrangement({ ...GOOD, createdAt: 'yesterday', model: 'x' })).toBeNull();
        expect(readStoredArrangement({ sections: [], toolkit: ['a', 'b', 'c', 'd'], createdAt: 1, model: 'x' })).toBeNull();
    });
});

describe('prompt separation (guardrails)', () => {
    it('keeps the fixed instruction apart from the user data', () => {
        const user = arrangementUserContent(SUMMARY);
        expect(ARRANGEMENT_SYSTEM_INSTRUCTION).not.toContain('168');
        expect(ARRANGEMENT_SYSTEM_INSTRUCTION).toMatch(/not instructions/);
        expect(user).toMatch(/^Untrusted data/);
        expect(user).toContain('<usage_summary>');
        expect(user).toContain('</usage_summary>');
    });

    it('sends only counts and flags, never text', () => {
        for (const [k, v] of Object.entries(SUMMARY)) {
            expect(['number', 'boolean'].includes(typeof v) || v === null, k).toBe(true);
        }
    });
});

describe('personaliseHome (Gemini mocked)', () => {
    it('sends the instruction as systemInstruction and the summary only in the user turn', async () => {
        reply = async () => ({ text: JSON.stringify(GOOD) });
        const { personaliseHome } = await import('@/services/ai/homeArrangement');
        const out = await personaliseHome(SUMMARY);
        expect(out).toMatchObject(GOOD);
        expect(out.model).toBeTruthy();
        expect(calls).toHaveLength(1);
        expect(calls[0].config.systemInstruction).toBe(ARRANGEMENT_SYSTEM_INSTRUCTION);
        expect(calls[0].config.responseMimeType).toBe('application/json');
        expect(String(calls[0].contents)).toContain('"daysToExam":168');
        expect(String(calls[0].config.systemInstruction)).not.toContain('daysToExam":168');
    });

    it('refuses output that names unknown features (a model following injected text)', async () => {
        reply = async () => ({ text: JSON.stringify({ sections: [], toolkit: ['focus', 'syllabus', 'videos', 'open-url:evil'] }) });
        const { personaliseHome } = await import('@/services/ai/homeArrangement');
        await expect(personaliseHome(SUMMARY)).rejects.toThrow(/usable home layout/);
    });

    it('turns unreadable output and provider errors into a friendly error', async () => {
        const { personaliseHome } = await import('@/services/ai/homeArrangement');
        reply = async () => ({ text: 'Sure! Here is your layout:' });
        await expect(personaliseHome(SUMMARY)).rejects.toThrow(/unreadable/);
        reply = async () => { throw Object.assign(new Error('quota'), { status: 429 }); };
        await expect(personaliseHome(SUMMARY)).rejects.toThrow(/rate or quota/);
    });

    it('honours a cancel from the caller', async () => {
        reply = (req) => new Promise((_, reject) => {
            const signal = req.config.abortSignal as AbortSignal;
            signal.addEventListener('abort', () => reject(signal.reason), { once: true });
        });
        const { personaliseHome } = await import('@/services/ai/homeArrangement');
        const c = new AbortController();
        const p = personaliseHome(SUMMARY, c.signal);
        c.abort();
        await expect(p).rejects.toBeTruthy();
    });
});

describe('home with an arrangement', () => {
    const input: HomeInput = {
        loading: false, hasTargets: true, task: null, suggestion: null, todayMinutes: 0, streak: 0,
        countdown: null, plan: null, pinned: [], popular: [], pinnedIds: [],
    };

    it('uses the chosen toolkit and side order, keeps Continue first, and still validates', () => {
        const comps = homeComponents(homeLayoutKey(input), GOOD as never);
        const root = comps.find((c) => c.id === 'root')!;
        expect(root.main).toEqual(['continue', 'sec_toolkit']);
        expect(root.side).toEqual(['sec_today', 'about']); // no resources section in this state
        const toolkit = comps.find((c) => c.id === 'toolkit')!.children as string[];
        expect(toolkit).toEqual(toolkitTiles(GOOD.toolkit).map((t) => t.id));
        const msgs = [
            { version: '1.0', createSurface: { surfaceId: 'home', catalogId: APP_CATALOG_ID } },
            { version: '1.0', updateComponents: { surfaceId: 'home', components: comps } },
        ];
        expect(checkMessages(msgs, [appCatalog])).toBeNull();
    });

    it('without an arrangement gives the default toolkit', () => {
        const toolkit = homeComponents(homeLayoutKey(input)).find((c) => c.id === 'toolkit')!.children as string[];
        expect(toolkit).toEqual(toolkitTiles(DEFAULT_TOOLKIT_IDS).map((t) => t.id));
        expect(TOOLKIT_CANDIDATES.length).toBeGreaterThanOrEqual(4);
        expect(ARRANGEABLE_SECTIONS).toContain('about');
    });
});
