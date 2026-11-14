'use client';

import React from 'react';
import { useTracker } from '@/context/TrackerContext';

// Helper to get last 7 days
function getLast7Days() {
    const days = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const dateStr = `${year}-${month}-${day}`;

        days.push({
            dateStr: dateStr,
            dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
            isToday: i === 0
        });
    }
    return days;
}

export default function WeeklyHoursChart() {
    const { state } = useTracker();
    const last7Days = getLast7Days();

    // Calculate duration per day
    const dataPoints = last7Days.map(day => {
        const dayData = state.history.find(h => h.id === day.dateStr);
        const totalMinutes = dayData
            ? dayData.tasks.filter(t => t.status === 'COMPLETED').reduce((acc, t) => acc + t.durationMinutes, 0)
            : 0;

        return {
            ...day,
            minutes: totalMinutes,
            hours: (totalMinutes / 60).toFixed(1)
        };
    });

    // Max for scaling (min 4 hours to avoid huge bars for 5 mins)
    const maxMinutes = Math.max(...dataPoints.map(d => d.minutes), 240);

    return (
        <div className="bg-surface-light dark:bg-surface-dark rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-800">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">Weekly Study Hours</h3>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">Target: 6 hours/day</p>
                </div>
                <div className="bg-primary/10 text-primary px-3 py-1 rounded-full text-sm font-medium">
                    Last 7 Days
                </div>
            </div>

            <div className="grid min-h-[240px] grid-cols-7 gap-2 sm:gap-4 items-end justify-items-center">
                {dataPoints.map((point, idx) => {
                    const heightPercent = Math.max((point.minutes / maxMinutes) * 100, 5);
                    const isTargetMet = point.minutes >= 360; // 6 hours

                    return (
                        <div key={point.dateStr} className="w-full flex flex-col items-center gap-2 group h-full justify-end">
                            <div className="w-full bg-gray-100 dark:bg-gray-700/30 rounded-t-sm h-[200px] relative overflow-hidden flex items-end">
                                <div
                                    className={`w-full transition-all duration-500 rounded-t-sm 
                                        ${isTargetMet ? 'bg-green-500 group-hover:bg-green-400' : 'bg-primary/60 group-hover:bg-primary/80'}
                                    `}
                                    style={{ height: `${heightPercent}%` }}
                                >
                                    {/* Tooltip */}
                                    <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                                        {point.hours}h
                                    </div>
                                </div>
                            </div>
                            <span className={`text-xs font-bold ${point.isToday ? 'text-primary' : 'text-gray-500 dark:text-gray-400'}`}>
                                {point.dayName}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
