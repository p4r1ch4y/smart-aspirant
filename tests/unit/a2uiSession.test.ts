import { describe, expect, it, vi } from 'vitest';
import { appCatalog, APP_CATALOG_ID } from '@/a2ui/catalogs';
import { createA2uiSession } from '@/a2ui/session';
import { checkMessages } from '@/a2ui/validate';
import { SANDBOX_SURFACE_ID, sandboxMessages } from '@/a2ui/sandboxSurface';

describe('A2UI session adapter', () => {
    it('creates a surface from createSurface, updateComponents and updateDataModel', () => {
        const session = createA2uiSession({ catalogs: [appCatalog] });
        expect(session.process(sandboxMessages())).toBe(true);
        const surface = session.processor.model.surfacesMap.get(SANDBOX_SURFACE_ID);
        expect(surface).toBeDefined();
        expect(surface?.catalog.id).toBe(APP_CATALOG_ID);
        expect(surface?.componentsModel.get('go_btn')).toBeDefined();
        session.dispose();
    });

    it('rejects a component that is not in the catalog and reports it', () => {
        const onError = vi.fn();
        const session = createA2uiSession({ catalogs: [appCatalog], onError });
        const messages = sandboxMessages();
        const update = messages[1].updateComponents as { components: Array<Record<string, unknown>> };
        update.components.push({ id: 'bad', component: 'ScriptRunner', code: 'alert(1)' });
        update.components[1].children = ['title', 'body', 'go_btn', 'bad'];
        expect(session.process(messages)).toBe(false);
        expect(onError).toHaveBeenCalledOnce();
        session.dispose();
    });

    it('refuses the openUrl function and unknown catalogs, and caps the component count', () => {
        const base = sandboxMessages();
        const withCall = structuredClone(base);
        (withCall[1].updateComponents as { components: Array<Record<string, unknown>> }).components[3].text = {
            '@call': 'openUrl', args: { url: 'javascript:alert(1)' },
        };
        expect(checkMessages(withCall, [appCatalog])).toMatch(/openUrl/);

        const otherCatalog = structuredClone(base);
        (otherCatalog[0].createSurface as Record<string, unknown>).catalogId = 'https://evil.example/catalog.json';
        expect(checkMessages(otherCatalog, [appCatalog])).toMatch(/unknown catalog/);

        const many = structuredClone(base);
        const comps = (many[1].updateComponents as { components: Array<Record<string, unknown>> }).components;
        for (let i = 0; i < 250; i++) comps.push({ id: `t${i}`, component: 'Text', text: 'x' });
        expect(checkMessages(many, [appCatalog])).toMatch(/more than/);

        expect(checkMessages(base, [appCatalog])).toBeNull();
    });

    it('refuses messages that are not protocol 1.0 or carry two operations', () => {
        expect(checkMessages([{ version: '0.9', createSurface: { surfaceId: 'a' } }], [appCatalog])).toMatch(/version/);
        expect(checkMessages([{ version: '1.0', createSurface: { surfaceId: 'a' }, deleteSurface: { surfaceId: 'a' } }], [appCatalog])).toMatch(/exactly one/);
    });

    it('rejects a message for a surface that was never created', () => {
        const onError = vi.fn();
        const session = createA2uiSession({ catalogs: [appCatalog], onError });
        const ok = session.process([
            { version: '1.0', updateComponents: { surfaceId: 'nope', components: [{ id: 'root', component: 'Text', text: 'x' }] } },
        ]);
        expect(ok).toBe(false);
        expect(onError).toHaveBeenCalled();
        session.dispose();
    });

    it('reports a button tap to onAction with its resolved context', () => {
        const onAction = vi.fn();
        const session = createA2uiSession({ catalogs: [appCatalog], onAction });
        session.process(sandboxMessages());
        const surface = session.processor.model.surfacesMap.get(SANDBOX_SURFACE_ID)!;
        surface.dispatchAction(
            { event: { name: 'startFocus', context: { minutes: 25 } } } as never,
            'go_btn',
        );
        expect(onAction).toHaveBeenCalledOnce();
        expect(onAction.mock.calls[0][0]).toMatchObject({
            name: 'startFocus',
            surfaceId: SANDBOX_SURFACE_ID,
            sourceComponentId: 'go_btn',
            context: { minutes: 25 },
        });
        session.dispose();
    });
});
