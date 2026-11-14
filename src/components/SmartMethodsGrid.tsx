import Link from 'next/link';
import React from 'react';

export default function SmartMethodsGrid() {
    return (
        <div className="lg:col-span-12">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Smart Methods &amp; Resources</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <Link href="/tracker" className="group relative bg-surface-light dark:bg-surface-dark p-5 rounded-xl border border-gray-100 dark:border-gray-800 hover:border-primary/50 transition-all hover:shadow-lg hover:-translate-y-1">
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-100 transition-opacity">
                        <span className="material-symbols-outlined text-primary">arrow_outward</span>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-pink-500/10 text-pink-500 flex items-center justify-center mb-3 group-hover:bg-pink-500 group-hover:text-white transition-colors">
                        <span className="material-symbols-outlined">timer</span>
                    </div>
                    <h4 className="font-bold text-gray-900 dark:text-white mb-1">Pomodoro Timer</h4>
                    <p className="text-xs text-gray-500">Focus techniques</p>
                </Link>
                <Link href="/tracker" className="group relative bg-surface-light dark:bg-surface-dark p-5 rounded-xl border border-gray-100 dark:border-gray-800 hover:border-primary/50 transition-all hover:shadow-lg hover:-translate-y-1">
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-100 transition-opacity">
                        <span className="material-symbols-outlined text-primary">arrow_outward</span>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center mb-3 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
                        <span className="material-symbols-outlined">quiz</span>
                    </div>
                    <h4 className="font-bold text-gray-900 dark:text-white mb-1">Daily Mock Test</h4>
                    <p className="text-xs text-gray-500">Test your knowledge</p>
                </Link>
                <Link href="/resources?tab=CURRENT_AFFAIRS" className="group relative bg-surface-light dark:bg-surface-dark p-5 rounded-xl border border-gray-100 dark:border-gray-800 hover:border-primary/50 transition-all hover:shadow-lg hover:-translate-y-1">
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-100 transition-opacity">
                        <span className="material-symbols-outlined text-primary">arrow_outward</span>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-teal-500/10 text-teal-500 flex items-center justify-center mb-3 group-hover:bg-teal-500 group-hover:text-white transition-colors">
                        <span className="material-symbols-outlined">newspaper</span>
                    </div>
                    <h4 className="font-bold text-gray-900 dark:text-white mb-1">Current Affairs</h4>
                    <p className="text-xs text-gray-500">Daily Updates</p>
                </Link>
                <Link href="#" className="group relative bg-surface-light dark:bg-surface-dark p-5 rounded-xl border border-gray-100 dark:border-gray-800 hover:border-primary/50 transition-all hover:shadow-lg hover:-translate-y-1">
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-100 transition-opacity">
                        <span className="material-symbols-outlined text-primary">arrow_outward</span>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-orange-500/10 text-orange-500 flex items-center justify-center mb-3 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                        <span className="material-symbols-outlined">forum</span>
                    </div>
                    <h4 className="font-bold text-gray-900 dark:text-white mb-1">Toppers Talk</h4>
                    <p className="text-xs text-gray-500">Community &amp; Tips</p>
                </Link>
            </div>
        </div>
    );
}
