import React from 'react';
import Link from 'next/link';
import CalendarExportButton from '@/components/CalendarExportButton';
import StreakCard from '@/components/StreakCard';
import CountdownCard from '@/components/CountdownCard';
import QuoteCard from '@/components/QuoteCard';
import ChartCard from '@/components/ChartCard';
import LearningList from '@/components/LearningList';
import SmartMethodsGrid from '@/components/SmartMethodsGrid';

export default function DashboardPage() {
    return (
        <>
            {/* Welcome Section */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight">Good Morning, Aspirant</h2>
                    <p className="text-gray-500 dark:text-gray-400 mt-2 text-lg">Consistency is the key to conquering UPSC. Let&apos;s make today count.</p>
                </div>
                <div className="flex gap-3">
                    <CalendarExportButton />
                    <Link href="/adaptive-tracker" className="flex items-center gap-2 px-4 py-2 bg-surface-light dark:bg-surface-dark border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-surface-dark-hover transition-colors">
                        <span className="material-symbols-outlined text-[18px]">calendar_month</span>
                        <span>Schedule</span>
                    </Link>
                    <Link href="/tracker" className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-blue-600 shadow-lg shadow-primary/25 transition-colors">
                        <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                        <span>Start Session</span>
                    </Link>
                </div>
            </div>

            {/* Main Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6">
                <StreakCard />
                <CountdownCard />
                <QuoteCard />
                <ChartCard />
                <LearningList />
                <SmartMethodsGrid />
            </div>
        </>
    );
}
