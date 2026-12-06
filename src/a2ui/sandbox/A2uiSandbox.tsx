'use client';

import { useState } from 'react';
import { Card, Segmented } from '@/design-kit/ui';
import { ThemeToggle } from '@/design-kit/theme';
import { A2uiSurfaceView, appCatalog, createA2uiSession, type A2uiAction, type A2uiSession } from '@/a2ui';
import { GALLERY_SURFACE_ID, SANDBOX_SURFACE_ID, galleryMessages, sandboxMessages } from '../sandboxSurface';

type View = 'gallery' | 'skeleton' | 'basic';

function buildSession(view: View, onAction: (a: A2uiAction) => void, onError: (m: string) => void): A2uiSession {
    const s = createA2uiSession({ catalogs: [appCatalog], onAction, onError });
    s.process(view === 'basic' ? sandboxMessages() : galleryMessages(view === 'gallery'));
    return s;
}

/**
 * Review page for the A2UI layer (/design/a2ui): every aspirant catalog component, their
 * loading skeletons, and the basic-catalog spike surface. Shows the last action a tap reported.
 * Check at 390, 820 and 1280 px in light and dark.
 */
export default function A2uiSandbox() {
    const [view, setView] = useState<View>('gallery');
    const [lastAction, setLastAction] = useState<A2uiAction | null>(null);
    const [errors, setErrors] = useState<string[]>([]);
    const onError = (m: string) => setErrors((e) => [...e, m]);
    // The page renders only in the browser (see A2uiSandboxLoader), so sessions are built in state.
    const [session, setSession] = useState<A2uiSession>(() => buildSession('gallery', setLastAction, onError));

    const switchTo = (next: View) => {
        session.dispose();
        setErrors([]);
        setLastAction(null);
        setView(next);
        setSession(buildSession(next, setLastAction, onError));
    };

    return (
        <div className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-xl font-bold text-text">A2UI catalog</h1>
                <ThemeToggle />
            </div>
            <Segmented
                aria-label="Surface"
                value={view}
                onChange={switchTo}
                options={[
                    { value: 'gallery', label: 'Components' },
                    { value: 'skeleton', label: 'Loading' },
                    { value: 'basic', label: 'Basic' },
                ]}
            />
            <A2uiSurfaceView
                key={view}
                session={session}
                surfaceId={view === 'basic' ? SANDBOX_SURFACE_ID : GALLERY_SURFACE_ID}
                fallback={<p className="text-danger">The surface could not be shown.</p>}
                onRenderError={onError}
            />
            <Card>
                <p className="text-sm text-muted">Last action reported to the app</p>
                <pre data-testid="last-action" className="overflow-x-auto text-sm text-text">
                    {lastAction ? JSON.stringify(lastAction, null, 2) : 'none yet'}
                </pre>
                {errors.length ? <p className="mt-2 text-sm text-danger">{errors.join(' | ')}</p> : null}
            </Card>
        </div>
    );
}
