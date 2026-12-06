'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import { A2uiSurfaceView, type A2uiAction } from '@/a2ui';
import { useSurface } from '@/a2ui/useSurface';
import { INTRO_DONE_ACTION, INTRO_SEEN_SETTING, INTRO_SLIDES, INTRO_SURFACE_ID, introComponents } from '@/a2ui/surfaces/intro';
import { setSetting } from '@/db';
import { Sheet } from '@/design-kit/ui';

const EMPTY = {};

/** Plain version of the slides, shown if the surface cannot render. */
function IntroFallback({ onDone }: { onDone: () => void }) {
    return (
        <div className="flex flex-col gap-4">
            {INTRO_SLIDES.map((s) => (
                <section key={s.id}>
                    <h3 className="text-base font-bold text-text">{s.title}</h3>
                    <p className="text-base text-muted">{s.body}</p>
                </section>
            ))}
            <button type="button" onClick={onDone} className="min-h-14 rounded-control bg-primary px-4 text-base font-semibold text-on-primary">
                Got it
            </button>
        </div>
    );
}

/**
 * The tour in a sheet. Closing it (X, Esc, backdrop) counts as Skip. Either way it is marked
 * seen, so Home never opens it again; Explore can still reopen it.
 */
export function IntroTour({ open, onClose, hasTargets }: { open: boolean; onClose: () => void; hasTargets: boolean }) {
    const router = useRouter();

    const finish = useCallback(
        (next: 'home' | 'pick-exam' | 'close') => {
            void setSetting(INTRO_SEEN_SETTING, true);
            onClose();
            if (next === 'pick-exam') router.push('/welcome');
        },
        [onClose, router],
    );

    const onAction = useCallback(
        (a: A2uiAction) => {
            if (a.name === INTRO_DONE_ACTION) finish(a.context.next === 'pick-exam' ? 'pick-exam' : 'home');
        },
        [finish],
    );

    if (!open) return null;
    return (
        <Sheet open={open} onClose={() => finish('close')} title="Welcome to Smart Aspirant">
            <IntroBody hasTargets={hasTargets} onAction={onAction} onFallbackDone={() => finish('close')} />
        </Sheet>
    );
}

function IntroBody({
    hasTargets, onAction, onFallbackDone,
}: { hasTargets: boolean; onAction: (a: A2uiAction) => void; onFallbackDone: () => void }) {
    const components = useMemo(() => introComponents(hasTargets), [hasTargets]);
    const { session, error } = useSurface({ surfaceId: INTRO_SURFACE_ID, components, data: EMPTY, onAction });
    const fallback = <IntroFallback onDone={onFallbackDone} />;
    if (error) return fallback;
    // Fixed minimum height in every state: the sheet is anchored to the bottom, so a body that
    // grew when the slides arrive would move its top edge (layout shift).
    return (
        <div className="min-h-[27rem]">
            <A2uiSurfaceView session={session} surfaceId={INTRO_SURFACE_ID} fallback={fallback} pending={null} />
        </div>
    );
}
