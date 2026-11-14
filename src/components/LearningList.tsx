'use client';

import Link from 'next/link';
import React from 'react';
import { useTracker } from '@/context/TrackerContext';
import { TaskStatus } from '@/types/tracker';

export default function LearningList() {
    const { state, startTask } = useTracker();
    const tasks = state.currentDayPlan?.tasks || [];

    // Sort: Pending first, then by priority
    const displayTasks = [...tasks]
        .filter(t => t.status !== TaskStatus.SKIPPED)
        .sort((a, b) => {
            if (a.status === b.status) return 0;
            return a.status === TaskStatus.PENDING ? -1 : 1;
        })
        .slice(0, 4); // Show top 4

    return (
        <div className="lg:col-span-4 bg-surface-light dark:bg-surface-dark rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-800 flex flex-col">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">Today&apos;s Focus</h3>
                <Link href="/tracker" className="text-sm text-primary hover:underline">View Planner</Link>
            </div>

            {displayTasks.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                    <p className="mb-2">No tasks scheduled.</p>
                    <Link href="/tracker" className="text-primary text-sm font-medium hover:underline">
                        Create a Plan
                    </Link>
                </div>
            ) : (
                <div className="space-y-4 flex-1 overflow-y-auto">
                    {displayTasks.map(task => {
                        const isCompleted = task.status === TaskStatus.COMPLETED;
                        const progress = isCompleted ? 100 : 0;
                        const colorClass = task.type === 'CORE' ? 'text-primary' : 'text-blue-500';
                        const bgClass = task.type === 'CORE' ? 'bg-primary/10' : 'bg-blue-500/10';
                        const barColor = task.type === 'CORE' ? 'bg-primary' : 'bg-blue-500';

                        return (
                            <div
                                key={task.id}
                                onClick={() => !isCompleted && startTask(task.id)}
                                className={`group flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-surface-dark-hover transition-colors cursor-pointer border border-transparent hover:border-gray-100 dark:hover:border-gray-700 ${isCompleted ? 'opacity-60' : ''}`}
                            >
                                <div className={`w-12 h-12 rounded-lg ${bgClass} ${colorClass} flex items-center justify-center shrink-0`}>
                                    <span className="material-symbols-outlined">
                                        {isCompleted ? 'check_circle' : 'play_circle'}
                                    </span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between mb-1">
                                        <h4 className={`text-sm font-semibold truncate text-gray-900 dark:text-white ${isCompleted ? 'line-through decoration-slate-500' : ''}`}>
                                            {task.title}
                                        </h4>
                                        <span className="text-xs font-medium text-gray-500">{task.durationMinutes}m</span>
                                    </div>
                                    <p className="text-xs text-gray-500 mb-2 truncate">{task.topic} • {task.subject}</p>
                                    {!isCompleted && (
                                        <div className="w-full bg-gray-200 dark:bg-gray-700 h-1.5 rounded-full">
                                            <div className={`${barColor} h-full rounded-full`} style={{ width: '0%' }}></div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
