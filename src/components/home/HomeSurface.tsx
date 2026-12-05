'use client';

import { useMemo, useState } from 'react';
import { A2uiSurfaceView } from '@/a2ui';
import { useAppActions } from '@/a2ui/useAppActions';
import { useSurface } from '@/a2ui/useSurface';
import { HOME_SURFACE_ID, homeComponents, homeData, homeLayoutKey } from '@/a2ui/surfaces/home';
import { TodayScreen } from '@/components/today/TodayScreen';
import { HomeSkeleton } from './HomeScreen';
import { HomeGreeting } from './HomeGreeting';
import { useHomeInput } from './useHomeInput';
import { useNow } from '@/components/today/hooks';
import { IntroTour } from '@/components/intro/IntroTour';
import { INTRO_SEEN_SETTING, shouldAutoOpenIntro } from '@/a2ui/surfaces/intro';
import { ARRANGEMENT_SETTING, readStoredArrangement } from '@/a2ui/surfaces/arrangement';
import { useSetting } from '@/db/hooks';

/** Home drawn by A2UI from local data. Falls back to the previous Today screen if the surface fails. */
export default function HomeSurface() {
    const now = useNow();
    const { input, name, settled } = useHomeInput(now);
    const onAction = useAppActions();

    const key = homeLayoutKey(input);
    const { continueKind, hasTargets, resources, hasPlan, hasCountdown } = key;
    // Optional AI arrangement (Settings > Home screen); re-checked on read, ignored if invalid.
    const storedArrangement = useSetting<unknown>(ARRANGEMENT_SETTING, null);
    const arrangementKey = JSON.stringify(readStoredArrangement(storedArrangement) ?? null);
    const components = useMemo(
        () => homeComponents({ continueKind, hasTargets, resources, hasPlan, hasCountdown }, JSON.parse(arrangementKey)),
        [continueKind, hasTargets, resources, hasPlan, hasCountdown, arrangementKey],
    );
    const data = useMemo(() => homeData(input), [input]);
    const { session, error } = useSurface({ surfaceId: HOME_SURFACE_ID, components, data, onAction, enabled: settled });

    // First visit: open the tour once. Closing it in any way stores intro.seen.
    const introSeen = useSetting<boolean>(INTRO_SEEN_SETTING, false);
    const [introClosed, setIntroClosed] = useState(false);
    const introOpen = !introClosed && shouldAutoOpenIntro(introSeen, input.loading ? undefined : input.hasTargets);

    if (error) return <TodayScreen />;
    if (!settled) return <HomeSkeleton />;
    return (
        // pb-24 on phones keeps the end of the page clear of the docked Continue bar. min-h-dvh keeps
        // the footer below the fold while content arrives, so it does not shift on screen.
        <div className="flex min-h-dvh flex-col gap-4 pb-24 sm:pb-0">
            <HomeGreeting now={now} name={name} />
            <A2uiSurfaceView session={session} surfaceId={HOME_SURFACE_ID} fallback={<TodayScreen />} pending={<HomeSkeleton withGreeting={false} />} />
            <IntroTour open={introOpen} onClose={() => setIntroClosed(true)} hasTargets={input.hasTargets} />
        </div>
    );
}
