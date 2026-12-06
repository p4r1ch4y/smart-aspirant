'use client';

import { useRouter } from 'next/navigation';
import { useMemo, type ReactNode } from 'react';
import { focusHref } from '@/components/handoff/prompt';
import { useTracker } from '@/context/TrackerContext';
import { useTodayPlan } from '@/components/planner/useTodayPlan';
import { usePlannerTasks } from '@/db';
import { nextTopicOf } from '@/components/home/useNextTopic';
import { useSessions, useSetting, useTargets } from '@/db/hooks';
import { toLocalDateKey } from '@/utils/date';
import { Countdowns } from './Countdowns';
import { QuickLinksCard } from '@/components/quicklinks/QuickLinksCard';
import { NextUp, type SyllabusNext } from './NextUp';
import { NoTargets } from './NoTargets';
import { PlanCard } from './PlanCard';
import { QuoteOfDay } from './QuoteOfDay';
import { TipOfDay } from './TipOfDay';
import { Skeleton } from './Skeleton';
import { SyllabusCard } from './SyllabusCard';
import { TodayHeader } from './TodayHeader';
import { WeekChart } from './WeekChart';
import { firstName, lastDayKeys, plansFromTasks, unifiedStreak, unifiedTodayMinutes, weeklyMinutes } from './helpers';
import { useColumnCount, useMounted, useNow } from './hooks';

export function TodayScreen() {
    const mounted = useMounted();
    if (!mounted) return <Skeleton className="h-64" />;
    return <TodayBody />;
}

function TodayBody() {
    const router = useRouter();
    const now = useNow();
    const todayKey = toLocalDateKey(now);
    const columns = useColumnCount();
    const { state, isInitialized } = useTracker();
    const targets = useTargets();
    const plan = useTodayPlan(todayKey);
    const tasks = usePlannerTasks();
    const profileName = useSetting<string>('profile.name', '');
    const weekKeys = lastDayKeys(todayKey);
    const sessions = useSessions(weekKeys[0], todayKey);
    const allSessions = useSessions('0000-00-00', todayKey);

    const allPlans = useMemo(() => plansFromTasks(tasks ?? []), [tasks]);
    const todaysTasks = useMemo(
        () => (plan ? plan.cards.map(c => ({ id: c.key, title: c.title, subject: c.subject, durationMinutes: c.minutes, status: 'PENDING' })) : []),
        [plan],
    );
    const days = sessions && isInitialized
        ? weeklyMinutes(todayKey, sessions, allPlans)
        : null;
    const todayMinutes = sessions && isInitialized
        ? unifiedTodayMinutes(todayKey, sessions, allPlans)
        : undefined;
    const streak = allSessions && isInitialized
        ? unifiedStreak(todayKey, allSessions, allPlans)
        : undefined;

    const first = plan?.nextCard ?? null;
    const pending = first && first.kind === 'task'
        ? { id: first.key, title: first.title, subject: first.subject, durationMinutes: first.minutes }
        : null;
    const syllabusSuggestion = useMemo<SyllabusNext | null>(() => {
        const hit = plan ? nextTopicOf(plan) : null;
        if (!hit) return null;
        const baseHref = focusHref(hit.examId, hit.topicId);
        return {
            kind: hit.kind,
            topicName: hit.topicName,
            subjectName: hit.subjectName,
            examShortName: hit.examShortName,
            focusHref: hit.kind === 'review' ? `${baseHref}&preset=25` : baseHref,
        };
    }, [plan]);

    const handleStart = () => router.push('/adaptive-tracker');

    const hasTargets = (targets?.length ?? 0) > 0;
    const loadingTargets = targets === undefined;

    const sections: Record<string, ReactNode> = {
        tip: <TipOfDay dateKey={todayKey} />,
        countdowns: <Countdowns targets={targets} todayKey={todayKey} />,
        next: (
            <NextUp
                task={pending}
                suggestion={syllabusSuggestion}
                onStart={handleStart}
                minutes={todayMinutes}
                streak={streak}
                plannerReady={isInitialized}
            />
        ),
        plan: <PlanCard tasks={todaysTasks} ready={isInitialized} />,
        syllabus: <SyllabusCard />,
        week: <WeekChart days={days} />,
        tools: <QuickLinksCard />,
        quote: <QuoteOfDay now={now} />,
    };
    const examCards = hasTargets || loadingTargets;
    const layouts: Record<1 | 2 | 3, string[][]> = {
        1: [['countdowns', 'next', 'plan', 'syllabus', 'week', 'tools', 'tip', 'quote']],
        2: [['next', 'plan'], ['countdowns', 'syllabus', 'week', 'tools', 'tip', 'quote']],
        3: [['countdowns', 'syllabus', 'tools'], ['next', 'plan'], ['week', 'tip', 'quote']],
    };
    const examOnly = new Set(['countdowns', 'syllabus']);

    return (
        <div className="flex flex-col gap-4">
            <TodayHeader now={now} name={firstName(profileName, state.userProfile?.name)} />
            {!examCards ? <NoTargets /> : null}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                {layouts[columns].map((col, i) => (
                    <div key={i} className="flex min-w-0 flex-1 flex-col gap-4">
                        {col.filter(id => examCards || !examOnly.has(id)).map(id => (
                            <div key={id}>{sections[id]}</div>
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}
