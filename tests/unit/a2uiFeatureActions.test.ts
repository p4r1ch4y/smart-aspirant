// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { A2uiSurfaceView, APP_CATALOG_ID, appCatalog, checkMessages, createA2uiSession, type A2uiMessage } from '@/a2ui';
import { createActionDispatcher, safeRoute } from '@/a2ui/actions';
import { isKnownUrl, resourceUrl } from '@/a2ui/links';
import {
    ADD_LINK_ACTION, PLAY_TALK_ACTION, courseToResume, roadmapAction, savedAction, techniquesAction, videosAction,
} from '@/a2ui/surfaces/featureActions';
import { pageActionComponents, pageActionData, pageActionKey, type PageAction } from '@/a2ui/surfaces/pageAction';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const course = (id: string, done: boolean[]) => ({
    id, title: `Course ${id}`, videos: done.map((completed, i) => ({ id: `${id}-v${i}`, title: `Lesson ${i + 1}`, completed })),
});
const talk = { id: 'talk-1', title: 'How to speak', speaker: 'Patrick Winston', minutes: 63 };
const suggestion = { kind: 'review' as const, examId: 'upsc-cse', topicId: 'polity.fr', topicName: 'Fundamental Rights', subjectName: 'Polity', examShortName: 'UPSC CSE' };

const messages = (id: string, a: PageAction): A2uiMessage[] => [
    { version: '1.0', createSurface: { surfaceId: id, catalogId: APP_CATALOG_ID } },
    { version: '1.0', updateComponents: { surfaceId: id, components: pageActionComponents(a) } },
    { version: '1.0', updateDataModel: { surfaceId: id, path: '/', value: pageActionData(a) } },
];

const ALL: Record<string, PageAction> = {
    videosResume: videosAction([course('a', [true, false, false])], talk),
    videosTalk: videosAction([course('a', [true, true])], talk),
    videosEmpty: videosAction([], null),
    saved: savedAction(),
    techniques: techniquesAction(),
    roadmapNext: roadmapAction(suggestion),
    roadmapNone: roadmapAction(null),
};

let root: Root | null = null;
let host: HTMLElement | null = null;
afterEach(() => {
    act(() => root?.unmount());
    host?.remove();
    root = null;
    host = null;
});

describe('feature page actions', () => {
    it('resumes the latest unfinished course, skipping finished ones', () => {
        expect(courseToResume([])).toBeNull();
        expect(courseToResume([course('a', [true])])).toBeNull();
        const hit = courseToResume([course('a', [false]), course('b', [true, false]), course('c', [true])]);
        expect(hit?.course.id).toBe('b');
        expect(hit?.next.id).toBe('b-v1');
    });

    it('picks resume, then a talk, then add for Videos', () => {
        expect(ALL.videosResume).toMatchObject({
            eyebrow: 'Continue watching', title: 'Course a', subtitle: 'Next: Lesson 2', meta: '1 of 3 done', button: 'Resume',
            action: { name: 'navigate', context: { href: '/videos?tab=library&course=a' } },
        });
        expect(ALL.videosTalk).toMatchObject({ title: 'How to speak', meta: '63 min', action: { name: PLAY_TALK_ACTION, context: { id: 'talk-1' } } });
        expect(ALL.videosEmpty.action).toEqual({ name: 'navigate', context: { href: '/videos?tab=library&add=1' } });
    });

    it('starts the right focus session from techniques and roadmap', () => {
        expect(ALL.techniques.action).toEqual({ name: 'startFocus', context: { preset: '25' } });
        expect(ALL.roadmapNext.action).toEqual({ name: 'startFocus', context: { examId: 'upsc-cse', topicId: 'polity.fr', preset: '25' } });
        expect(roadmapAction({ ...suggestion, kind: 'continue' }).action.context).not.toHaveProperty('preset');
        expect(ALL.roadmapNone.action).toEqual({ name: 'navigate', context: { href: '/syllabus' } });
        expect(ALL.saved.action.name).toBe(ADD_LINK_ACTION);
    });

    it('keeps Roadmap inline (the map fills the screen) and docks the rest', () => {
        for (const [name, a] of Object.entries(ALL)) {
            const root = pageActionComponents(a)[0];
            expect(root.placement, name).toBe(name.startsWith('roadmap') ? 'inline' : 'dock');
        }
    });

    it('produces valid payloads whose navigate targets pass the allowlist', () => {
        const dispatch = createActionDispatcher({
            navigate: vi.fn(), openExternal: vi.fn(), togglePin: vi.fn(), resourceUrl, isKnownUrl,
        });
        for (const [name, a] of Object.entries(ALL)) {
            expect(checkMessages(messages(name, a), [appCatalog]), name).toBeNull();
            if (a.action.name === 'navigate') expect(safeRoute(a.action.context.href), name).not.toBeNull();
            if (a.action.name === 'navigate' || a.action.name === 'startFocus') {
                expect(dispatch({ name: a.action.name, context: a.action.context, surfaceId: 's', sourceComponentId: 'c' }), name).toBe('handled');
            }
        }
    });

    it('rebuilds the layout only when the action changes, not the copy', () => {
        const a = ALL.videosTalk;
        expect(pageActionKey({ ...a, title: 'Other title' })).toBe(pageActionKey(a));
        expect(pageActionKey({ ...a, action: { name: PLAY_TALK_ACTION, context: { id: 'talk-2' } } })).not.toBe(pageActionKey(a));
    });

    it('renders the docked bar and reports the tap', async () => {
        const onAction = vi.fn();
        const session = createA2uiSession({ catalogs: [appCatalog], onAction });
        expect(session.process(messages('videos-action', ALL.videosResume))).toBe(true);
        host = document.createElement('div');
        document.body.appendChild(host);
        root = createRoot(host);
        await act(async () => {
            root!.render(createElement(A2uiSurfaceView, { session, surfaceId: 'videos-action', fallback: 'FALLBACK' }));
        });
        const dock = host.querySelector('[data-dock="continue"]')!;
        expect(dock.textContent).toContain('Course a');
        await act(async () => (dock.querySelector('button') as HTMLButtonElement).click());
        expect(onAction.mock.calls[0][0]).toMatchObject({ name: 'navigate', context: { href: '/videos?tab=library&course=a' } });
    });
});
