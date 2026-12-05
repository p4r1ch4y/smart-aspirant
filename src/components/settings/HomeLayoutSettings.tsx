'use client';

import { useMemo, useRef, useState } from 'react';
import { ARRANGEMENT_SETTING, readStoredArrangement, type UsageSummary } from '@/a2ui/surfaces/arrangement';
import { toolkitTiles } from '@/a2ui/surfaces/home';
import { useHomeInput } from '@/components/home/useHomeInput';
import { useNow } from '@/components/today/hooks';
import { useTracker } from '@/context/TrackerContext';
import { WATCHED_SETTING_KEY, sanitizeWatched } from '@/data/videos/recommendedTalks';
import { setSetting, useSetting } from '@/db';
import { Button, Icon, useToast } from '@/design-kit/ui';
import { personaliseHome } from '@/services/ai/homeArrangement';
import { useGeminiKey } from '@/services/ai/useGeminiKey';
import { friendlyAiMessage } from '@/services/geminiService';

const NO_IDS: readonly string[] = [];

/** Counts and flags only; this exact object is what leaves the browser. */
export function buildUsageSummary(input: ReturnType<typeof useHomeInput>['input'], extra: { coursesInProgress: number; talksWatched: number }): UsageSummary {
    return {
        hasExam: input.hasTargets,
        daysToExam: input.countdown?.days ?? null,
        minutesToday: input.todayMinutes ?? 0,
        streakDays: input.streak ?? 0,
        reviewsDue: input.suggestion?.kind === 'review',
        topicInProgress: input.suggestion?.kind === 'continue',
        pinnedLinks: input.pinnedIds.length,
        videoCoursesInProgress: extra.coursesInProgress,
        talksWatched: extra.talksWatched,
        hasPlanToday: input.plan !== null,
    };
}

/** Settings card: let Gemini (the user's own key) arrange Home, or reset it. */
export function HomeLayoutSettings() {
    const toast = useToast();
    const now = useNow();
    const { input } = useHomeInput(now);
    const { state } = useTracker();
    const key = useGeminiKey();
    const stored = readStoredArrangement(useSetting<unknown>(ARRANGEMENT_SETTING, null));
    const watched = useSetting<unknown>(WATCHED_SETTING_KEY, NO_IDS);
    const [busy, setBusy] = useState(false);
    const abortRef = useRef<AbortController | null>(null);

    const summary = useMemo(
        () =>
            buildUsageSummary(input, {
                coursesInProgress: (state.videoCourses ?? []).filter((c) => c.videos.some((v) => !v.completed)).length,
                talksWatched: sanitizeWatched(watched ?? NO_IDS).length,
            }),
        [input, state.videoCourses, watched],
    );

    const personalise = async () => {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        setBusy(true);
        try {
            const arrangement = await personaliseHome(summary, controller.signal);
            await setSetting(ARRANGEMENT_SETTING, arrangement);
            toast.show('Your home is rearranged. Reset it here any time.', 'success');
        } catch (e) {
            if (!controller.signal.aborted) toast.show(friendlyAiMessage(e), 'danger');
        } finally {
            setBusy(false);
        }
    };

    const reset = async () => {
        await setSetting(ARRANGEMENT_SETTING, null);
        toast.show('Home is back to the default layout.');
    };

    const hasKey = key.hasKey;
    return (
        <section aria-labelledby="home-layout-heading" className="rounded-card border border-border bg-surface p-6">
            <div className="flex items-center gap-2">
                <Icon name="dashboard_customize" className="text-2xl text-primary" />
                <h3 id="home-layout-heading" className="text-xl font-bold text-text">Home screen</h3>
            </div>
            <p className="mt-2 text-base text-muted">
                Let Gemini pick the four toolkit shortcuts and the order of your Home sections, based on how you use the app.
                Continue always stays first.
            </p>
            <p className="mt-2 text-sm text-muted">
                {stored
                    ? `Current: personalised, toolkit ${toolkitTiles(stored.toolkit).map((t) => t.title).join(', ')}.`
                    : 'Current: default layout.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
                <Button icon="auto_awesome" onClick={personalise} loading={busy} disabled={!hasKey || busy}>
                    Personalise my home
                </Button>
                {stored ? (
                    <Button variant="secondary" icon="restart_alt" onClick={reset} disabled={busy}>
                        Reset to default
                    </Button>
                ) : null}
            </div>
            {hasKey ? (
                <p className="mt-3 text-sm text-muted">
                    Your key stays in this browser and the request goes straight to Google. Only counts are sent (minutes today,
                    streak, number of pinned links, courses in progress), never your notes, names or links.
                </p>
            ) : (
                <p className="mt-3 text-sm text-muted">
                    This needs your own Gemini key (add it in the AI section above). Home works fully without it.
                </p>
            )}
        </section>
    );
}
