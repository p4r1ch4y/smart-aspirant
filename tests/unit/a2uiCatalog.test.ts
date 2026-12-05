// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { A2uiSurfaceView, APP_CATALOG_ID, appCatalog, createA2uiSession, type A2uiMessage } from '@/a2ui';
import { GALLERY_SURFACE_ID, galleryMessages } from '@/a2ui/sandboxSurface';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ASPIRANT = ['ContinueCard', 'FeatureTile', 'ResourceTile', 'StatChip', 'SectionHeader', 'TileGrid', 'Stack', 'SplitLayout', 'IntroSlide', 'IntroCarousel'];
const BASIC = ['Text', 'Row', 'Column', 'Card', 'Button', 'Icon'];

/** Property names each implementation in props.ts reads. Must match the schema keys. */
const PROP_NAMES: Record<string, string[]> = {
    ContinueCard: ['eyebrow', 'title', 'subtitle', 'meta', 'icon', 'buttonLabel', 'placement', 'onPress', 'weight'],
    FeatureTile: ['title', 'description', 'icon', 'tone', 'badge', 'onPress', 'weight'],
    ResourceTile: ['title', 'subtitle', 'icon', 'pinned', 'onPress', 'onTogglePin', 'weight'],
    StatChip: ['label', 'value', 'icon', 'tone', 'weight'],
    SectionHeader: ['title', 'description', 'actionLabel', 'onAction', 'weight'],
    TileGrid: ['children', 'size', 'weight'],
    Stack: ['children', 'gap', 'direction', 'weight'],
    SplitLayout: ['main', 'side', 'weight'],
    IntroSlide: ['icon', 'title', 'body', 'points', 'tone', 'weight'],
    IntroCarousel: ['children', 'finishLabel', 'onFinish', 'weight'],
};

let root: Root | null = null;
let host: HTMLElement | null = null;

afterEach(() => {
    act(() => root?.unmount());
    host?.remove();
    root = null;
    host = null;
});

async function render(messages: A2uiMessage[], onAction = vi.fn()) {
    const errors: string[] = [];
    const session = createA2uiSession({ catalogs: [appCatalog], onAction, onError: (m) => errors.push(m) });
    const ok = session.process(messages);
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    await act(async () => {
        root!.render(createElement(A2uiSurfaceView, { session, surfaceId: GALLERY_SURFACE_ID, fallback: 'FALLBACK' }));
    });
    return { el: host, ok, errors, onAction };
}

function buttonByText(el: HTMLElement, text: string): HTMLButtonElement {
    const b = [...el.querySelectorAll('button')].find((x) => x.textContent?.includes(text));
    if (!b) throw new Error(`no button "${text}"`);
    return b;
}

describe('aspirant catalog v1', () => {
    it('has the aspirant components and the basic ones under one id', () => {
        expect(appCatalog.id).toBe(APP_CATALOG_ID);
        for (const name of [...ASPIRANT, ...BASIC]) expect(appCatalog.components.has(name)).toBe(true);
        expect(appCatalog.functions.has('formatString')).toBe(true);
    });

    it('schema keys match the props each implementation reads (parity)', () => {
        for (const [name, keys] of Object.entries(PROP_NAMES)) {
            const schema = appCatalog.components.get(name)!.schema as unknown as { shape: Record<string, unknown> };
            expect(Object.keys(schema.shape).sort(), name).toEqual([...keys].sort());
        }
    });

    it('rejects an unknown property and a bad enum before anything renders', () => {
        const bad = galleryMessages();
        const comps = (bad[1].updateComponents as { components: Array<Record<string, unknown>> }).components;
        comps.find((c) => c.id === 't1')!.html = '<img onerror=alert(1)>';
        const s1 = createA2uiSession({ catalogs: [appCatalog], onError: vi.fn() });
        expect(s1.process(bad)).toBe(false);

        const badTone = galleryMessages();
        (badTone[1].updateComponents as { components: Array<Record<string, unknown>> }).components.find((c) => c.id === 's1')!.tone = 'red';
        const s2 = createA2uiSession({ catalogs: [appCatalog], onError: vi.fn() });
        expect(s2.process(badTone)).toBe(false);

        const badIcon = galleryMessages();
        (badIcon[1].updateComponents as { components: Array<Record<string, unknown>> }).components.find((c) => c.id === 's1')!.icon = 'x" onclick="y';
        const s3 = createA2uiSession({ catalogs: [appCatalog], onError: vi.fn() });
        expect(s3.process(badIcon)).toBe(false);
    });

    it('falls back safely when a bound tone or icon is not a known value', async () => {
        const msgs = galleryMessages();
        const t1 = (msgs[1].updateComponents as { components: Array<Record<string, unknown>> }).components.find((c) => c.id === 't1')!;
        t1.tone = 'constructor';
        t1.icon = 'x" onclick="y';
        const { el, ok } = await render(msgs);
        expect(ok).toBe(true);
        const tile = buttonByText(el, 'Study techniques');
        expect(tile.innerHTML).toContain('bg-primary/10');
        expect(tile.innerHTML).toContain('>apps<');
        expect(tile.innerHTML).not.toContain('onclick');
    });

    it('renders every component with bound data', async () => {
        const { el, ok, errors } = await render(galleryMessages());
        expect(errors).toEqual([]);
        expect(ok).toBe(true);
        const text = el.textContent ?? '';
        for (const s of ['Fundamental Rights', 'Spaced review due', 'UPSC CSE - Polity', 'Start 25m review', 'Your toolkit',
            'Study techniques', 'Videos', 'Roadmap', 'Saved', '1h 20m', '172 days', 'NCERT textbooks', 'PIB press releases']) {
            expect(text, s).toContain(s);
        }
        expect(text).not.toContain('FALLBACK');
        // Saved badge comes from the data model.
        expect(buttonByText(el, 'Saved').textContent).toContain('4');
    });

    it('uses real buttons with accessible names and pin state', async () => {
        const { el } = await render(galleryMessages());
        const pins = [...el.querySelectorAll('button[aria-pressed]')];
        expect(pins.map((b) => b.getAttribute('aria-label'))).toEqual(['Unpin NCERT textbooks', 'Pin PIB press releases']);
        expect(pins.map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
        for (const b of el.querySelectorAll('button')) {
            expect(b.getAttribute('type')).toBe('button');
            expect((b.textContent ?? '').trim() || b.getAttribute('aria-label')).toBeTruthy();
        }
        expect(el.querySelector('h2')?.textContent).toBe('Fundamental Rights');
    });

    it('reports taps with their action name and context', async () => {
        const { el, onAction } = await render(galleryMessages());
        await act(async () => buttonByText(el, 'Start 25m review').click());
        await act(async () => buttonByText(el, 'Videos').click());
        await act(async () => buttonByText(el, 'See all').click());
        await act(async () => (el.querySelector('button[aria-label="Pin PIB press releases"]') as HTMLElement).click());
        const calls = onAction.mock.calls.map((c) => [c[0].name, c[0].context]);
        expect(calls).toEqual([
            ['startFocus', { minutes: 25 }],
            ['navigate', { href: '/videos' }],
            ['navigate', { href: '/explore' }],
            ['togglePin', { id: 'pib' }],
        ]);
    });

    it('shows skeletons, not empty text, before the data model arrives', async () => {
        const { el } = await render(galleryMessages(false));
        expect(el.querySelector('[aria-busy="true"]')).not.toBeNull();
        expect(el.textContent).not.toContain('Start 25m review');
        // Static titles still render.
        expect(el.textContent).toContain('Study techniques');
    });

    it('matches the gallery snapshot', async () => {
        const { el } = await render(galleryMessages());
        expect(el.innerHTML).toMatchSnapshot();
    });
});
