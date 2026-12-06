import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createActionDispatcher, focusRoute, safeExternalUrl, safeRoute, type ActionDeps } from '@/a2ui/actions';
import { isKnownUrl, resourceUrl, togglePinSetting } from '@/a2ui/links';
import type { A2uiAction } from '@/a2ui/session';
import { getResources, MAX_PINNED } from '@/data/resources';
import { getDb } from '@/db/db';
import { getSetting, setSetting } from '@/db/repo';
import { PINNED_SETTING } from '@/components/quicklinks/usePinnedResources';

const act = (name: string, context: Record<string, unknown> = {}): A2uiAction => ({
    name, context, surfaceId: 's', sourceComponentId: 'c',
});

function deps(overrides: Partial<ActionDeps> = {}) {
    const d = {
        navigate: vi.fn<(href: string) => void>(),
        openExternal: vi.fn<(url: string) => void>(),
        togglePin: vi.fn<(id: string) => boolean | void>(),
        openPanel: vi.fn<(panel: string) => void>(),
        resourceUrl,
        isKnownUrl,
        onRejected: vi.fn(),
    };
    return { ...d, ...overrides } as typeof d & ActionDeps;
}

const someResource = getResources()[0];

describe('safeRoute', () => {
    it('allows known in-app routes with a query string', () => {
        expect(safeRoute('/videos')).toBe('/videos');
        expect(safeRoute('/videos/')).toBe('/videos');
        expect(safeRoute('/tracker?exam=upsc-cse&preset=25')).toBe('/tracker?exam=upsc-cse&preset=25');
        expect(safeRoute('/library#notes')).toBe('/library');
    });

    it('blocks other origins, protocols, path tricks and unknown pages', () => {
        for (const bad of ['https://evil.example', '//evil.example/x', 'javascript:alert(1)', '/\\evil.example',
            '/admin', '/videos/../admin', 'videos', '', null, 42, '/'.padEnd(400, 'a')]) {
            expect(safeRoute(bad), String(bad)).toBeNull();
        }
    });
});

describe('safeExternalUrl', () => {
    it('allows https URLs from the curated list only', () => {
        expect(safeExternalUrl(someResource.url, isKnownUrl)).toBe(new URL(someResource.url).href);
        expect(safeExternalUrl('https://gemini.google.com/app', isKnownUrl)).toBe('https://gemini.google.com/app');
    });

    it('blocks javascript:, data:, http:, credentials and unknown sites', () => {
        for (const bad of ['javascript:alert(1)', 'data:text/html,<script>alert(1)</script>',
            someResource.url.replace('https:', 'http:'), 'https://user:pw@gemini.google.com/app',
            'https://evil.example/', 'not a url', undefined]) {
            expect(safeExternalUrl(bad, isKnownUrl), String(bad)).toBeNull();
        }
    });
});

describe('focusRoute', () => {
    it('builds /tracker with checked params and drops bad ones', () => {
        expect(focusRoute({})).toBe('/tracker');
        expect(focusRoute({ minutes: 25 })).toBe('/tracker?preset=25');
        expect(focusRoute({ preset: 'free', examId: 'upsc-cse', topicId: 'polity.fr' })).toBe('/tracker?exam=upsc-cse&topic=polity.fr&preset=free');
        expect(focusRoute({ minutes: 7, examId: '../x', topicId: '<b>' })).toBe('/tracker');
    });
});

describe('action dispatcher', () => {
    it('navigates to allowed routes and rejects the rest', () => {
        const d = deps();
        const dispatch = createActionDispatcher(d);
        expect(dispatch(act('navigate', { href: '/roadmap' }))).toBe('handled');
        expect(dispatch(act('navigate', { href: 'https://evil.example' }))).toBe('rejected');
        expect(d.navigate.mock.calls).toEqual([['/roadmap']]);
        expect(d.onRejected).toHaveBeenCalledOnce();
    });

    it('opens resources by id and known URLs, never javascript: URLs', () => {
        const d = deps();
        const dispatch = createActionDispatcher(d);
        expect(dispatch(act('openResource', { id: someResource.id }))).toBe('handled');
        expect(dispatch(act('openResource', { id: 'nope' }))).toBe('rejected');
        expect(dispatch(act('openUrl', { url: 'javascript:alert(1)' }))).toBe('rejected');
        expect(dispatch(act('openUrl', { url: 'https://notebooklm.google.com' }))).toBe('handled');
        expect(d.openExternal.mock.calls.map((c) => c[0])).toEqual([someResource.url, 'https://notebooklm.google.com/']);
    });

    it('starts focus and planner tasks', () => {
        const d = deps();
        const dispatch = createActionDispatcher(d);
        dispatch(act('startFocus', { minutes: 25, examId: 'upsc-cse' }));
        dispatch(act('startTask', { taskId: 't-1' }));
        dispatch(act('startTask', { taskId: 't-2', examId: 'upsc-cse', topicId: 'polity.fr' }));
        expect(d.navigate.mock.calls).toEqual([
            ['/tracker?exam=upsc-cse&preset=25'],
            ['/tracker?preset=25'],
            ['/tracker?exam=upsc-cse&topic=polity.fr&preset=25'],
        ]);
        expect(dispatch(act('startTask', {}))).toBe('rejected');
    });

    it('toggles pins only for curated resources, and ignores unknown actions', () => {
        const d = deps();
        const dispatch = createActionDispatcher(d);
        expect(dispatch(act('togglePin', { id: someResource.id }))).toBe('handled');
        expect(dispatch(act('togglePin', { id: 'made-up' }))).toBe('rejected');
        expect(dispatch(act('deleteEverything'))).toBe('rejected');
        expect(d.togglePin.mock.calls).toEqual([[someResource.id]]);
    });

    it('opens page panels only when the page handles them', () => {
        const withPanel = deps();
        expect(createActionDispatcher(withPanel)(act('openPanel', { panel: 'intro' }))).toBe('handled');
        expect(withPanel.openPanel).toHaveBeenCalledWith('intro');
        expect(createActionDispatcher(deps({ openPanel: undefined }))(act('openPanel', { panel: 'intro' }))).toBe('rejected');
    });
});

describe('togglePinSetting (Dexie)', () => {
    beforeEach(async () => {
        const db = getDb()!;
        await Promise.all(db.tables.map((t) => t.clear()));
    });

    it('pins and unpins in the settings table', async () => {
        expect(await togglePinSetting(someResource.id)).toBe(true);
        expect(await getSetting(PINNED_SETTING, [])).toEqual([someResource.id]);
        expect(await togglePinSetting(someResource.id)).toBe(true);
        expect(await getSetting(PINNED_SETTING, [])).toEqual([]);
    });

    it('refuses a new pin at the limit', async () => {
        const ids = getResources().slice(0, MAX_PINNED).map((r) => r.id);
        await setSetting(PINNED_SETTING, ids);
        const extra = getResources()[MAX_PINNED].id;
        expect(await togglePinSetting(extra)).toBe(false);
        expect(await getSetting(PINNED_SETTING, [])).toEqual(ids);
    });
});
