// @vitest-environment jsdom
import { existsSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { A2uiSurfaceView, APP_CATALOG_ID, appCatalog, checkMessages, createA2uiSession, type A2uiMessage } from '@/a2ui';
import { safeRoute } from '@/a2ui/actions';
import { EXPLORE_GROUPS, EXPLORE_SURFACE_ID, TOUR_HREF, exploreComponents, exploreData, filterExplore } from '@/a2ui/surfaces/explore';
import { PRIMARY_ITEMS, SECONDARY_ITEMS } from '@/components/shell/navConfig';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const features = EXPLORE_GROUPS.flatMap((g) => g.features);
const messages = (groups = EXPLORE_GROUPS): A2uiMessage[] => [
    { version: '1.0', createSurface: { surfaceId: EXPLORE_SURFACE_ID, catalogId: APP_CATALOG_ID } },
    { version: '1.0', updateComponents: { surfaceId: EXPLORE_SURFACE_ID, components: exploreComponents() } },
    { version: '1.0', updateDataModel: { surfaceId: EXPLORE_SURFACE_ID, path: '/', value: exploreData(groups) } },
];

let root: Root | null = null;
let host: HTMLElement | null = null;
afterEach(() => {
    act(() => root?.unmount());
    host?.remove();
    root = null;
    host = null;
});

describe('explore content', () => {
    it('covers every feature the user asked for and every secondary page', () => {
        const ids = features.map((f) => f.id);
        for (const id of ['study-techniques', 'videos', 'roadmap', 'resources', 'saved', 'planner', 'exams', 'ai-tools', 'intro']) {
            expect(ids, id).toContain(id);
        }
        const hrefs = new Set(features.map((f) => f.href.split('?')[0]));
        for (const item of [...PRIMARY_ITEMS, ...SECONDARY_ITEMS]) {
            if (item.id === 'today' || item.id === 'explore') continue;
            expect(hrefs.has(item.href), item.href).toBe(true);
        }
        expect(new Set(ids).size).toBe(ids.length);
    });

    it('has no dead links: every route is allowed and has a page', () => {
        for (const f of features) {
            const route = safeRoute(f.href);
            expect(route, f.href).not.toBeNull();
            const path = route!.split('?')[0];
            expect(existsSync(`src/app/(main)${path}/page.tsx`), path).toBe(true);
        }
        expect(TOUR_HREF).toBe('/explore?tour=1');
    });

    it('keeps benefit lines short enough for a tile', () => {
        for (const f of features) expect(f.benefit.length, f.id).toBeLessThanOrEqual(60);
    });

    it('filters by every word across title, benefit and group', () => {
        const ids = (q: string) => filterExplore(q).flatMap((g) => g.features.map((f) => f.id));
        expect(ids('')).toHaveLength(features.length);
        expect(ids('VIDEOS')).toEqual(['videos']);
        expect(ids('pomodoro')).toEqual(['study-techniques']);
        expect(ids('watch')).toEqual(['videos', 'resources', 'saved']);
        expect(ids('gemini')).toEqual(['ai-tools']);
        expect(ids('zzz')).toEqual([]);
        expect(filterExplore('timer').map((g) => g.id)).toEqual(['study']);
    });
});

describe('explore surface', () => {
    it('validates and renders nested group and feature lists', async () => {
        expect(checkMessages(messages(), [appCatalog])).toBeNull();
        const onAction = vi.fn();
        const session = createA2uiSession({ catalogs: [appCatalog], onAction, onError: (m) => { throw new Error(m); } });
        expect(session.process(messages())).toBe(true);
        host = document.createElement('div');
        document.body.appendChild(host);
        root = createRoot(host);
        await act(async () => {
            root!.render(createElement(A2uiSurfaceView, { session, surfaceId: EXPLORE_SURFACE_ID, fallback: 'FALLBACK' }));
        });
        for (const g of EXPLORE_GROUPS) expect(host.textContent).toContain(g.title);
        const buttons = [...host.querySelectorAll('button')];
        expect(buttons).toHaveLength(features.length);
        const roadmap = buttons.find((b) => b.textContent?.includes('Roadmap'))!;
        const tour = buttons.find((b) => b.textContent?.includes('What can this app do?'))!;
        await act(async () => roadmap.click());
        await act(async () => tour.click());
        expect(onAction.mock.calls.map((c) => [c[0].name, c[0].context])).toEqual([
            ['navigate', { href: '/roadmap' }],
            ['navigate', { href: '/explore?tour=1' }],
        ]);

        // A search only swaps the data model.
        await act(async () => {
            session.process([{ version: '1.0', updateDataModel: { surfaceId: EXPLORE_SURFACE_ID, path: '/', value: exploreData(filterExplore('videos')) } }]);
        });
        expect(host.querySelectorAll('button')).toHaveLength(1);
        expect(host.textContent).toContain('Watch and read');
        expect(host.textContent).not.toContain('Planner');
    });
});
