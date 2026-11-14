'use client';

import React from 'react';
import Link from 'next/link';
import AiKeySettings from '@/components/settings/AiKeySettings';
import ProfileSettings from '@/components/settings/ProfileSettings';
import { WellnessSettings } from '@/components/wellness/WellnessSettings';
import { ThemeToggle } from '@/design-kit/theme/ThemeToggle';
import { useTheme } from '@/design-kit/theme/useTheme';
import { ACCENTS } from '@/design-kit/theme/themeCore';

const ROUTES = [
    { name: 'Dashboard', path: '/dashboard', icon: 'dashboard', desc: 'Main overview' },
    { name: 'Focus Tracker', path: '/tracker', icon: 'timer', desc: 'Log study hours' },
    { name: 'Adaptive Schedule', path: '/adaptive-tracker', icon: 'calendar_month', desc: 'Smart planning' },
    { name: 'Smart Methods', path: '/methods', icon: 'psychology', desc: 'Study techniques' },
    { name: 'Resource Library', path: '/resources', icon: 'menu_book', desc: 'External materials' },
    { name: 'My Library', path: '/library', icon: 'local_library', desc: 'Personal notes' },
    { name: 'Exam Roadmap', path: '/roadmap', icon: 'map', desc: 'Syllabus tracking' },
    { name: 'Tips & Tricks', path: '/tips', icon: 'lightbulb', desc: 'Quick advice' },
    { name: 'Video Lectures', path: '/videos', icon: 'video_library', desc: 'Curated content' },
];

export default function SettingsPage() {
    const { accent, setAccent } = useTheme();

    return (
        <div className="max-w-4xl mx-auto space-y-10">
            <div>
                <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Settings</h2>
                <p className="text-gray-500 dark:text-gray-400 mt-2">Customize your experience and explore all features.</p>
            </div>

            <ProfileSettings />

            {/* Theme Selection */}
            <section className="bg-surface-light dark:bg-surface-dark rounded-xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
                <div className="flex items-center gap-2 mb-6">
                    <span className="material-symbols-outlined text-primary">palette</span>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">Appearance</h3>
                </div>

                <div className="space-y-6">
                    <div>
                        <p className="text-sm font-medium text-muted mb-2">Colour mode</p>
                        <ThemeToggle className="w-full sm:w-auto" />
                    </div>
                    <div>
                        <p id="accent-label" className="text-sm font-medium text-muted mb-2">Accent colour</p>
                        <div role="radiogroup" aria-labelledby="accent-label" className="flex flex-wrap gap-3">
                            {ACCENTS.map((a) => (
                                <button
                                    key={a.id}
                                    type="button"
                                    role="radio"
                                    aria-checked={accent === a.id}
                                    aria-label={a.name}
                                    title={a.name}
                                    onClick={() => setAccent(a.id)}
                                    className={`flex size-11 items-center justify-center rounded-full border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${accent === a.id ? 'border-text' : 'border-transparent'}`}
                                >
                                    <span className="flex size-8 items-center justify-center rounded-full" style={{ backgroundColor: a.color }}>
                                        {accent === a.id && <span aria-hidden="true" className="material-symbols-outlined text-white text-lg">check</span>}
                                    </span>
                                </button>
                            ))}
                        </div>
                        <p className="text-sm text-muted mt-2">{ACCENTS.find((a) => a.id === accent)?.name}</p>
                    </div>
                </div>
            </section>

            <AiKeySettings />

            <WellnessSettings />

            {/* Sitemap / Routes */}
            <section className="bg-surface-light dark:bg-surface-dark rounded-xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
                <div className="flex items-center gap-2 mb-6">
                    <span className="material-symbols-outlined text-primary">alt_route</span>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">Application Map</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {ROUTES.map((route) => (
                        <Link
                            key={route.path}
                            href={route.path}
                            className="flex items-center gap-4 p-4 rounded-xl bg-gray-50 dark:bg-black/20 hover:bg-white dark:hover:bg-surface-dark-hover border border-transparent hover:border-gray-200 dark:hover:border-gray-700 transition-all group"
                        >
                            <div className="w-10 h-10 rounded-lg bg-white dark:bg-surface-dark flex items-center justify-center text-gray-500 group-hover:text-primary group-hover:shadow-md transition-all">
                                <span className="material-symbols-outlined">{route.icon}</span>
                            </div>
                            <div>
                                <h4 className="font-bold text-gray-900 dark:text-white text-sm group-hover:text-primary transition-colors">{route.name}</h4>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{route.desc}</p>
                            </div>
                            <span className="material-symbols-outlined text-gray-300 group-hover:text-primary ml-auto opacity-0 group-hover:opacity-100 transition-opacity text-sm">arrow_forward</span>
                        </Link>
                    ))}
                </div>
            </section>

            {/* Version Info */}
            <div className="text-center pt-8 pb-4 border-t border-gray-200 dark:border-gray-800">
                <p className="text-xs text-gray-400 font-mono">Ver: 0.301225.1830</p>
            </div>
        </div>
    );
}
