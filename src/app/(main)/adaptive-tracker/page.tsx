'use client';

import React from 'react';
import { useTracker } from '@/context/TrackerContext';
import { Layout } from '@/components/tracker/Layout';
import { Dashboard } from '@/components/tracker/screens/Dashboard';
import { Landing } from '@/components/tracker/screens/Landing';
import { Onboarding, type OnboardingMeta } from '@/components/tracker/screens/Onboarding';
import { StudyMode } from '@/components/tracker/screens/StudyMode';
import AiStatusNotice from '@/components/AiStatusNotice';
import { hasIndexedDb, useTargets } from '@/db';
import type { RoadmapItem, UserProfile } from '@/types/tracker';

export default function AdaptiveTrackerPage() {
    const {
        state,
        updateState,
        startTask,
        finishTask,
        guestThemeMode,
        setGuestThemeMode,
        completeOnboarding,
        isInitialized
    } = useTracker();

    // Users who picked exams in the first-run flow skip the planner's Landing step.
    const targets = useTargets();
    const targetsReady = targets !== undefined || (isInitialized && !hasIndexedDb());
    const hasTargets = (targets?.length ?? 0) > 0;

    const handleComplete = (profile: UserProfile, roadmap: RoadmapItem[], meta?: OnboardingMeta) => {
        completeOnboarding(profile, roadmap, meta?.dayOneTasks);
        // Seed the countdown from the chosen exam, but never overwrite one the user set.
        if (meta?.examTarget && !state.examTarget) updateState({ examTarget: meta.examTarget });
    };


    // Helper for Study Mode task finding
    const activeTask = state.currentDayPlan?.tasks.find(t => t.id === state.activeTaskId);

    return (
        <Layout>
            <div className="px-4 pt-4"><AiStatusNotice /></div>
            {state.view === 'LANDING' && !targetsReady && (
                <div className="flex h-64 items-center justify-center text-slate-500" role="status">Loading...</div>
            )}
            {state.view === 'LANDING' && targetsReady && !hasTargets && (
                <Landing
                    onStart={() => updateState({ view: 'ONBOARDING' })}
                    mode={guestThemeMode || 'DARK'}
                    onToggleMode={() => setGuestThemeMode(guestThemeMode === 'LIGHT' ? 'DARK' : 'LIGHT')}
                />
            )}
            {((state.view === 'LANDING' && targetsReady && hasTargets) || state.view === 'ONBOARDING') && (
                <Onboarding onComplete={handleComplete} />
            )}
            {state.view === 'DASHBOARD' && (
                <Dashboard
                    state={state}
                    onUpdateState={updateState}
                    onStartTask={startTask}
                />
            )}
            {state.view === 'STUDY_MODE' && activeTask && (
                <StudyMode
                    task={activeTask}
                    onFinish={finishTask}
                    onExit={() => updateState({ view: 'DASHBOARD', activeTaskId: null })}
                />
            )}
            {state.view === 'STUDY_MODE' && !activeTask && (
                <div className="flex h-screen items-center justify-center text-slate-500">
                    Task not found. <button onClick={() => updateState({ view: 'DASHBOARD' })} className="ml-2 text-indigo-400 underline">Go Back</button>
                </div>
            )}
        </Layout>
    );
}
