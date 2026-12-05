// @vitest-environment jsdom
import { createElement, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { A2uiSurfaceView, appCatalog, createA2uiSession } from '@/a2ui';
import { SANDBOX_SURFACE_ID, sandboxMessages } from '@/a2ui/sandboxSurface';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let host: HTMLElement | null = null;

afterEach(() => {
    act(() => root?.unmount());
    host?.remove();
    root = null;
    host = null;
});

async function mount(session: ReturnType<typeof createA2uiSession>, fallbackText = 'FALLBACK') {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    await act(async () => {
        root!.render(
            createElement(A2uiSurfaceView, {
                session,
                surfaceId: SANDBOX_SURFACE_ID,
                fallback: createElement('p', null, fallbackText),
            }),
        );
    });
    return host;
}

describe('A2UI React rendering (React 19 + jsdom)', () => {
    it('draws the static surface, resolving bound text from the data model', async () => {
        const session = createA2uiSession({ catalogs: [appCatalog] });
        session.process(sandboxMessages());
        const el = await mount(session);
        expect(el.textContent).toContain('A2UI is rendering');
        expect(el.textContent).toContain('Start 25 minute focus');
        expect(el.textContent).not.toContain('FALLBACK');
    });

    it('reports a tap on the button to onAction', async () => {
        const onAction = vi.fn();
        const session = createA2uiSession({ catalogs: [appCatalog], onAction });
        session.process(sandboxMessages());
        const el = await mount(session);
        const button = el.querySelector('button, a2ui-button, [role="button"]');
        expect(button).not.toBeNull();
        await act(async () => {
            (button as HTMLElement).click();
        });
        expect(onAction).toHaveBeenCalledOnce();
        expect(onAction.mock.calls[0][0]).toMatchObject({ name: 'startFocus', context: { minutes: 25 } });
    });

    it('shows the fallback when the surface does not exist', async () => {
        const session = createA2uiSession({ catalogs: [appCatalog] });
        const el = await mount(session);
        expect(el.textContent).toBe('FALLBACK');
    });
});
