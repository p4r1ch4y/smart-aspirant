'use client';

import React from 'react';
import { useTracker } from '@/context/TrackerContext';

export default function StreakCard() {
    const { state } = useTracker();
    const streak = state.userProfile?.streak || 0;

    return (
        <div className="lg:col-span-3 bg-surface-light dark:bg-surface-dark rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-800 flex flex-col justify-between relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
            <div>
                <p className="text-gray-500 dark:text-gray-400 font-medium text-sm uppercase tracking-wider">Current Streak</p>
                <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-5xl font-black text-gray-900 dark:text-white">{streak}</span>
                    <span className="text-lg text-gray-500 dark:text-gray-400 font-medium">Days</span>
                </div>
            </div>

            {streak > 3 ? (
                <div className="mt-4 flex items-center gap-2 text-orange-500">
                    <span className="material-symbols-outlined fill-current">local_fire_department</span>
                    <span className="text-sm font-bold">You&apos;re on fire!</span>
                </div>
            ) : (
                <div className="mt-4 flex items-center gap-2 text-gray-400">
                    <span className="material-symbols-outlined">local_fire_department</span>
                    <span className="text-sm">Start your streak today!</span>
                </div>
            )}


            <div className="w-full bg-gray-100 dark:bg-gray-700 h-1.5 rounded-full mt-4 overflow-hidden">
                {/* Visual cap at 30 days for progress bar */}
                <div className="bg-orange-500 h-full rounded-full transition-all duration-1000" style={{ width: `${Math.min(100, (streak / 30) * 100)}%` }}></div>
            </div>
            {/* <p className="text-xs text-gray-400 mt-2">Personal best: 45 days</p> */}
        </div>
    );
}
