'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import AiKeySettings from '@/components/settings/AiKeySettings';

const THEMES = [
    { id: 'default', name: 'Original Blue', color: '#1387ec' },
    { id: 'paper', name: 'Paper Yellow', color: '#eab308' },
    { id: 'deep-blue', name: 'Deep Blue', color: '#2563eb' },
    { id: 'forest', name: 'Forest Green', color: '#16a34a' },
    { id: 'orange', name: 'Focus Orange', color: '#ea580c' },
];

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
    const [currentTheme, setCurrentTheme] = useState('default');

    useEffect(() => {
        const savedTheme = localStorage.getItem('app-theme') || 'default';
        setCurrentTheme(savedTheme);
        document.documentElement.setAttribute('data-theme', savedTheme);
    }, []);

    const handleThemeChange = (themeId: string) => {
        setCurrentTheme(themeId);
        document.documentElement.setAttribute('data-theme', themeId);
        localStorage.setItem('app-theme', themeId);
    };

    return (
        <div className="max-w-4xl mx-auto space-y-10">
            <div>
                <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Settings</h2>
                <p className="text-gray-500 dark:text-gray-400 mt-2">Customize your experience and explore all features.</p>
            </div>

            {/* Theme Selection */}
            <section className="bg-surface-light dark:bg-surface-dark rounded-xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
                <div className="flex items-center gap-2 mb-6">
                    <span className="material-symbols-outlined text-primary">palette</span>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">Appearance</h3>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                    {THEMES.map((theme) => (
                        <button
                            key={theme.id}
                            onClick={() => handleThemeChange(theme.id)}
                            className={`relative group flex flex-col items-center gap-3 p-4 rounded-xl border-2 transition-all ${currentTheme === theme.id
                                ? 'border-primary bg-primary/5'
                                : 'border-transparent bg-gray-50 dark:bg-black/20 hover:border-gray-200 dark:hover:border-gray-700'
                                }`}
                        >
                            <div
                                className="w-12 h-12 rounded-full shadow-sm flex items-center justify-center transform group-hover:scale-110 transition-transform"
                                style={{ backgroundColor: theme.color }}
                            >
                                {currentTheme === theme.id && (
                                    <span className="material-symbols-outlined text-white font-bold">check</span>
                                )}
                            </div>
                            <span className={`text-sm font-medium ${currentTheme === theme.id ? 'text-primary' : 'text-gray-600 dark:text-gray-400'}`}>
                                {theme.name}
                            </span>
                        </button>
                    ))}
                </div>
            </section>

            <AiKeySettings />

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
