'use client';

import Link from 'next/link';
import React from 'react';
import { useTracker } from '@/context/TrackerContext';

export default function Sidebar() {
    const { mobileMenuOpen, closeMobileMenu } = useTracker();

    return (
        <>
            {/* Mobile Overlay */}
            {mobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 md:hidden"
                    onClick={closeMobileMenu}
                />
            )}

            {/* Sidebar */}
            <aside className={`
                fixed md:static inset-y-0 left-0 z-50 w-64 bg-surface-light dark:bg-surface-dark border-r border-gray-200 dark:border-gray-800 flex flex-col justify-between transition-transform duration-300 ease-in-out md:transform-none
                ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
            `}>
                <div className="p-6">
                    <div className="flex items-center justify-between mb-10">
                        <div className="flex items-center gap-3">
                            <div className="bg-primary/20 p-2 rounded-lg text-primary">
                                <span className="material-symbols-outlined text-3xl">school</span>
                            </div>
                            <div>
                                <h1 className="text-xl font-bold leading-none tracking-tight">Aspirant AI</h1>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">UPSC Prep</p>
                            </div>
                        </div>
                        <button onClick={closeMobileMenu} className="md:hidden text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                            <span className="material-symbols-outlined">close</span>
                        </button>
                    </div>

                    <nav className="space-y-2">
                        <Link href="/dashboard" onClick={closeMobileMenu} className="flex items-center gap-3 px-4 py-3 rounded-lg bg-primary text-white shadow-lg shadow-primary/30 transition-all">
                            <span className="material-symbols-outlined text-[20px]">dashboard</span>
                            <span className="text-sm font-medium">Dashboard</span>
                        </Link>
                        <Link href="/adaptive-tracker" onClick={closeMobileMenu} className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-surface-dark-hover transition-colors">
                            <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
                            <span className="text-sm font-medium">Adaptive Tracker</span>
                        </Link>
                        <Link href="/tracker" onClick={closeMobileMenu} className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-surface-dark-hover transition-colors">
                            <span className="material-symbols-outlined text-[20px]">timer</span>
                            <span className="text-sm font-medium">Simple Tracker</span>
                        </Link>
                        <Link href="/resources" onClick={closeMobileMenu} className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-surface-dark-hover transition-colors">
                            <span className="material-symbols-outlined text-[20px]">library_books</span>
                            <span className="text-sm font-medium">Resources</span>
                        </Link>
                        <Link href="/methods" onClick={closeMobileMenu} className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-surface-dark-hover transition-colors">
                            <span className="material-symbols-outlined text-[20px]">psychology</span>
                            <span className="text-sm font-medium">Smart Methods</span>
                        </Link>
                        <Link href="/library" onClick={closeMobileMenu} className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-surface-dark-hover transition-colors">
                            <span className="material-symbols-outlined text-[20px]">local_library</span>
                            <span className="text-sm font-medium">Library</span>
                        </Link>
                        <Link href="/tips" onClick={closeMobileMenu} className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-surface-dark-hover transition-colors">
                            <span className="material-symbols-outlined text-[20px]">tips_and_updates</span>
                            <span className="text-sm font-medium">Tips &amp; Tools</span>
                        </Link>
                    </nav>
                </div>
                <div className="p-6 border-t border-gray-200 dark:border-gray-800">
                    <Link href="/settings" onClick={closeMobileMenu} className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-surface-dark-hover transition-colors">
                        <span className="material-symbols-outlined text-[20px]">settings</span>
                        <span className="text-sm font-medium">Settings</span>
                    </Link>
                    <Link href="/logout" onClick={closeMobileMenu} className="flex items-center gap-3 px-4 py-3 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors mt-1">
                        <span className="material-symbols-outlined text-[20px]">logout</span>
                        <span className="text-sm font-medium">Log Out</span>
                    </Link>
                </div>
            </aside>
        </>
    );
}
