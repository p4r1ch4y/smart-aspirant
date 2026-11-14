'use client';

import React from 'react';
import { useTracker } from '@/context/TrackerContext';
import { Layout } from '@/components/tracker/Layout';
import { Dashboard } from '@/components/tracker/screens/Dashboard';
import { Landing } from '@/components/tracker/screens/Landing';
import { Onboarding } from '@/components/tracker/screens/Onboarding';
import { StudyMode } from '@/components/tracker/screens/StudyMode';
import AiStatusNotice from '@/components/AiStatusNotice';

export default function AdaptiveTrackerPage() {
    const {
        state,
        updateState,
        startTask,
        finishTask,
        guestThemeMode,
        setGuestThemeMode,
        completeOnboarding
    } = useTracker();


    // Helper for Study Mode task finding
    const activeTask = state.currentDayPlan?.tasks.find(t => t.id === state.activeTaskId);

    return (
        <Layout>
            <div className="px-4 pt-4"><AiStatusNotice /></div>
            {state.view === 'LANDING' && (
                <Landing
                    onStart={() => updateState({ view: 'ONBOARDING' })}
                    mode={guestThemeMode || 'DARK'}
                    onToggleMode={() => setGuestThemeMode(guestThemeMode === 'LIGHT' ? 'DARK' : 'LIGHT')}
                />
            )}
            {state.view === 'ONBOARDING' && (
                <Onboarding onComplete={completeOnboarding} />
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
