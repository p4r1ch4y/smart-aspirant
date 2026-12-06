// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { A2uiSurfaceView, APP_CATALOG_ID, appCatalog, checkMessages, createA2uiSession, type A2uiMessage } from '@/a2ui';
import {
    HOME_SURFACE_ID, TOOLKIT, continueKindOf, homeComponents, homeData, homeLayoutKey, type HomeInput,
} from '@/a2ui/surfaces/home';
import { getResources } from '@/data/resources';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const [r1, r2, r3] = getResources();

const BASE: HomeInput = {
    loading: false,
    hasTargets: true,
    task: null,
    suggestion: null,
    todayMinutes: 80,
    streak: 6,
    countdown: { examShortName: 'UPSC CSE', stageShortName: 'Prelims', days: 172 },
    plan: null,
    pinned: [],
    popular: [r1, r2],
    pinnedIds: [],
};

const STATES: Record<string, HomeInput> = {
    loading: { ...BASE, loading: true, todayMinutes: undefined, streak: undefined },
    noTarget: { ...BASE, hasTargets: false, countdown: null },
    task: { ...BASE, task: { id: 'task-1', title: 'Read Laxmikanth ch. 7', subject: 'Polity', durationMinutes: 45 }, plan: { done: 1, total: 3 } },
    review: { ...BASE, suggestion: { kind: 'review', examId: 'upsc-cse', topicId: 'polity.fr', topicName: 'Fundamental Rights', subjectName: 'Polity', examShortName: 'UPSC CSE' } },
    continue: { ...BASE, suggestion: { kind: 'continue', examId: 'upsc-cse', topicId: 'eco.inflation', topicName: 'Inflation', subjectName: 'Economy', examShortName: 'UPSC CSE' } },
    idle: { ...BASE },
    pinned: { ...BASE, pinned: [r3], pinnedIds: [r3.id] },
};

function messagesFor(input: HomeInput): A2uiMessage[] {
    return [
        { version: '1.0', createSurface: { surfaceId: HOME_SURFACE_ID, catalogId: APP_CATALOG_ID } },
        { version: '1.0', updateComponents: { surfaceId: HOME_SURFACE_ID, components: homeComponents(homeLayoutKey(input)) } },
        { version: '1.0', updateDataModel: { surfaceId: HOME_SURFACE_ID, path: '/', value: homeData(input) } },
    ];
}

let root: Root | null = null;
let host: HTMLElement | null = null;
afterEach(() => {
    act(() => root?.unmount());
    host?.remove();
    root = null;
    host = null;
});

async function render(input: HomeInput) {
    const onAction = vi.fn();
    const errors: string[] = [];
    const session = createA2uiSession({ catalogs: [appCatalog], onAction, onError: (m) => errors.push(m) });
    const ok = session.process(messagesFor(input));
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    await act(async () => {
        root!.render(createElement(A2uiSurfaceView, { session, surfaceId: HOME_SURFACE_ID, fallback: 'FALLBACK' }));
    });
    return { el: host, ok, errors, onAction };
}

/** The inline card is hidden on phones and the docked bar is hidden from 640px; both carry the same button. */
function dockButton(el: HTMLElement): HTMLButtonElement {
    return el.querySelector('[data-dock="continue"] button') as HTMLButtonElement;
}

describe('home surface builder', () => {
    it('picks the Continue state in priority order', () => {
        expect(continueKindOf(STATES.loading)).toBe('loading');
        expect(continueKindOf(STATES.task)).toBe('task');
        expect(continueKindOf({ ...STATES.task, hasTargets: false })).toBe('task');
        expect(continueKindOf(STATES.noTarget)).toBe('no-target');
        expect(continueKindOf(STATES.review)).toBe('review');
        expect(continueKindOf(STATES.continue)).toBe('continue');
        expect(continueKindOf(STATES.idle)).toBe('idle');
    });

    it('produces payloads that pass validation in every state', () => {
        for (const [name, input] of Object.entries(STATES)) {
            expect(checkMessages(messagesFor(input), [appCatalog]), name).toBeNull();
            const session = createA2uiSession({ catalogs: [appCatalog], onError: (m) => { throw new Error(`${name}: ${m}`); } });
            expect(session.process(messagesFor(input)), name).toBe(true);
            session.dispose();
        }
    });

    it('orders sections Continue, toolkit, resources, today', () => {
        const comps = homeComponents(homeLayoutKey(STATES.idle));
        const byId = new Map(comps.map((c) => [c.id, c]));
        const root = byId.get('root')!;
        expect(root.component).toBe('SplitLayout');
        // Phones stack main then side, so this is the phone order.
        expect([...(root.main as string[]), ...(root.side as string[])]).toEqual(['continue', 'sec_toolkit', 'sec_res', 'sec_today', 'about']);
        expect(byId.get('about')!.onPress).toEqual({ event: { name: 'navigate', context: { href: '/explore?tour=1' } } });
        expect(byId.get('sec_toolkit')!.children).toEqual(['toolkit_head', 'toolkit']);
        expect(byId.get('sec_res')!.children).toEqual(['res_head', 'res_list']);
        expect(byId.get('sec_today')!.children).toEqual(['today_head', 'stats']);
    });

    it('omits empty sections', () => {
        const comps = homeComponents(homeLayoutKey({ ...STATES.noTarget, popular: [] }));
        const ids = comps.map((c) => c.id);
        expect(ids).not.toContain('res_head');
        expect(ids).not.toContain('sec_res');
        expect(ids).not.toContain('stat_exam');
    });

    it('formats stats and leaves them out while loading', () => {
        expect(homeData(STATES.idle).stats).toEqual({ minutes: '1h 20m', streak: '6 days', examLabel: 'UPSC CSE Prelims', examDays: '172 days' });
        expect(homeData(STATES.loading).stats).toEqual({ examLabel: 'UPSC CSE Prelims', examDays: '172 days' });
        expect(homeData(STATES.loading).next).toBeUndefined();
        expect(homeData({ ...STATES.idle, streak: 1, countdown: { ...BASE.countdown!, days: 0 } }).stats).toMatchObject({ streak: '1 day', examDays: 'Today' });
    });
});

describe('home surface rendering', () => {
    it('shows every toolkit feature and the docked Continue in each state', async () => {
        const { el, errors } = await render(STATES.review);
        expect(errors).toEqual([]);
        for (const t of TOOLKIT) expect(el.textContent).toContain(t.title);
        expect(dockButton(el).textContent).toContain('Start 25 min review');
        expect(el.querySelector('[data-dock="continue"]')!.className).toContain('fixed');
    });

    it.each([
        ['task', 'startTask', { taskId: 'task-1' }],
        ['review', 'startFocus', { preset: '25', examId: 'upsc-cse', topicId: 'polity.fr' }],
        ['continue', 'startFocus', { examId: 'upsc-cse', topicId: 'eco.inflation' }],
        ['idle', 'startFocus', { preset: '25' }],
        ['noTarget', 'navigate', { href: '/welcome' }],
    ])('Continue in state %s sends %s', async (state, name, context) => {
        const { el, onAction } = await render(STATES[state]);
        await act(async () => dockButton(el).click());
        expect(onAction).toHaveBeenCalledOnce();
        expect(onAction.mock.calls[0][0]).toMatchObject({ name, context });
    });

    it('renders resources from the template list and pins by id', async () => {
        const { el, onAction } = await render(STATES.idle);
        expect(el.textContent).toContain('Popular free resources');
        expect(el.textContent).toContain(r1.title);
        expect(el.textContent).toContain(r2.title);
        await act(async () => (el.querySelector(`button[aria-label="Pin ${r2.title}"]`) as HTMLElement).click());
        const open = [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(r1.title))!;
        await act(async () => open.click());
        expect(onAction.mock.calls.map((c) => [c[0].name, c[0].context])).toEqual([
            ['togglePin', { id: r2.id }],
            ['openResource', { id: r1.id }],
        ]);
    });

    it('labels pinned resources and the Saved badge', async () => {
        const { el } = await render(STATES.pinned);
        expect(el.textContent).toContain('Your pinned links');
        expect(el.querySelector(`button[aria-label="Unpin ${r3.title}"]`)?.getAttribute('aria-pressed')).toBe('true');
        const saved = [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('Saved'))!;
        expect(saved.textContent).toContain('1');
    });

    it('shows skeletons while loading, not placeholder text', async () => {
        const { el } = await render(STATES.loading);
        expect(el.querySelector('[data-dock="continue"] [aria-busy="true"]')).not.toBeNull();
        expect(el.textContent).not.toContain('undefined');
    });

    it('updates bound values in place when the data model changes', async () => {
        const session = createA2uiSession({ catalogs: [appCatalog] });
        session.process(messagesFor(STATES.idle));
        host = document.createElement('div');
        document.body.appendChild(host);
        root = createRoot(host);
        await act(async () => {
            root!.render(createElement(A2uiSurfaceView, { session, surfaceId: HOME_SURFACE_ID, fallback: 'FALLBACK' }));
        });
        expect(host.textContent).toContain('1h 20m');
        await act(async () => {
            session.process([{ version: '1.0', updateDataModel: { surfaceId: HOME_SURFACE_ID, path: '/', value: homeData({ ...STATES.idle, todayMinutes: 95 }) } }]);
        });
        expect(host.textContent).toContain('1h 35m');
    });
});
