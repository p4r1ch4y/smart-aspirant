'use client';

import React from 'react';
import { useTracker } from '@/context/TrackerContext';

// Helper to get last 7 days keys (Local Time safe)
function getLast7Days() {
    const days = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        // Use 'en-CA' for YYYY-MM-DD format which respects local time by default in modern browsers? 
        // Actually best is manual to be safe across environments or consistent offset.
        // Let's use string manipulation on localparts.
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

export default function ChartCard() {
    const { state } = useTracker();
    const last7Days = getLast7Days();

    // Calculate max value for scaling
    // We count completed tasks per day from history
    const dataPoints = last7Days.map(day => {
        const dayData = state.history.find(h => h.id === day.dateStr);
        // Count completed tasks manually if not pre-calculated
        const completedCount = dayData ? dayData.tasks.filter(t => t.status === 'COMPLETED').length : 0;
        return {
            ...day,
            count: completedCount
        };
    });

    const maxCount = Math.max(...dataPoints.map(d => d.count), 5); // Minimum scale of 5

    return (
        <div className="lg:col-span-8 bg-surface-light dark:bg-surface-dark rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-800">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">Weekly Activity</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Tasks completed over the last 7 days.</p>
                </div>
                <div className="flex gap-2 text-sm">
                    <span className="px-2 py-1 rounded bg-green-500/10 text-green-600 dark:text-green-400 font-medium flex items-center gap-1">
                        <span className="material-symbols-outlined text-sm">check_circle</span>
                        {dataPoints.reduce((acc, curr) => acc + curr.count, 0)} Tasks Done
                    </span>
                </div>
            </div>

            {/* Chart */}
            <div className="h-48 flex items-end justify-between gap-2 md:gap-4 w-full px-2 pt-8">
                {dataPoints.map((point, index) => {
                    const heightPercent = Math.max((point.count / maxCount) * 100, 5); // Min 5% height
                    const isHigh = point.count >= 4;
                    const isZero = point.count === 0;

                    return (
                        <div key={point.dateStr} className="group flex flex-col items-center gap-2 flex-1 h-full justify-end cursor-default">
                            <div className="w-full relative h-[85%] flex items-end">
                                <div
                                    className={`w-full rounded-t-lg relative transition-all duration-500 ease-out 
                                        ${point.isToday
                                            ? 'bg-primary shadow-[0_0_15px_rgba(37,99,235,0.3)]'
                                            : isHigh
                                                ? 'bg-indigo-400 dark:bg-indigo-500'
                                                : isZero
                                                    ? 'bg-gray-100 dark:bg-gray-800' // Ghost bar for 0
                                                    : 'bg-blue-300 dark:bg-blue-700/50'
                                        }
                                        ${!isZero && 'hover:brightness-110'}
                                    `}
                                    style={{ height: `${heightPercent}%` }}
                                >
                                    {/* Tooltip */}
                                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] py-1.5 px-3 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none shadow-xl transform translate-y-2 group-hover:translate-y-0 duration-200">
                                        <div className="font-bold">{point.count} Tasks</div>
                                        <div className="text-[9px] text-gray-400 font-normal">{point.dayName}</div>
                                        {/* Little Arrow */}
                                        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
                                    </div>
                                </div>
                            </div>
                            <span className={`text-[10px] md:text-xs font-medium uppercase tracking-wider ${point.isToday ? 'text-primary font-bold' : 'text-gray-400'}`}>
                                {point.dayName.charAt(0)}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
