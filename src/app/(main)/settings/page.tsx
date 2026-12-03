'use client';

import React from 'react';
import Link from 'next/link';
import AiKeySettings from '@/components/settings/AiKeySettings';
import ProfileSettings from '@/components/settings/ProfileSettings';
import { WellnessSettings } from '@/components/wellness/WellnessSettings';
import { ThemeToggle } from '@/design-kit/theme/ThemeToggle';
import { useTheme } from '@/design-kit/theme/useTheme';
import { setSetting } from '@/db/repo';
import { useSetting } from '@/db/hooks';
import { ACCENTS } from '@/design-kit/theme/themeCore';

const ROUTES = [
    { name: 'Dashboard', path: '/dashboard', icon: 'dashboard', desc: 'Main overview' },
    { name: 'Focus Tracker', path: '/tracker', icon: 'timer', desc: 'Log study hours' },
    { name: 'Adaptive Schedule', path: '/adaptive-tracker', icon: 'calendar_month', desc: 'Smart planning' },
    { name: 'Study Techniques', path: '/study-techniques', icon: 'lightbulb', desc: 'Methods and tips' },
    { name: 'Resource Library', path: '/resources', icon: 'menu_book', desc: 'External materials' },
    { name: 'My Library', path: '/library', icon: 'local_library', desc: 'Personal notes' },
    { name: 'Exam Roadmap', path: '/roadmap', icon: 'map', desc: 'Syllabus tracking' },
    { name: 'Videos', path: '/videos', icon: 'smart_display', desc: 'Recommended talks and your courses' },
];

export default function SettingsPage() {
    const { accent, setAccent } = useTheme();
    const showDaily = useSetting<boolean>('tips.showDaily', true) ?? true;

    return (
        <div className="max-w-4xl mx-auto space-y-10">
            <div>
                <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Settings</h1>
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
                                        {accent === a.id && <span aria-hidden="true" className="material-symbols-outlined text-on-primary text-lg">check</span>}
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

            <section className="bg-surface-light dark:bg-surface-dark rounded-xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
                <div className="flex items-center gap-2 mb-4">
                    <span className="material-symbols-outlined text-primary">lightbulb</span>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">Study techniques</h3>
                </div>
                <button
                    type="button"
                    role="switch"
                    aria-checked={showDaily}
                    onClick={() => void setSetting('tips.showDaily', !showDaily)}
                    className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl py-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                    <span className="min-w-0">
                        <span className="block text-base text-text">Daily study technique card on Today</span>
                        <span className="block text-sm text-muted">One short card a day. You can dismiss it.</span>
                    </span>
                    <span aria-hidden="true" className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${showDaily ? 'bg-primary' : 'bg-border'}`}>
                        <span className={`absolute left-0.5 top-0.5 size-6 rounded-full transition-transform ${showDaily ? 'translate-x-5 bg-on-primary' : 'translate-x-0 bg-surface'}`} />
                    </span>
                </button>
            </section>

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
                <p className="text-xs text-gray-400 font-mono">Ver: {process.env.NEXT_PUBLIC_APP_VERSION ?? 'dev'}</p>
            </div>
        </div>
    );
}
