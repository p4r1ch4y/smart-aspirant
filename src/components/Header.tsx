'use client';

import Link from 'next/link';
import { useTracker } from '@/context/TrackerContext';

const initialsOf = (name: string) =>
    name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part[0]?.toUpperCase() ?? '')
        .join('') || 'A';

export default function Header() {
    const { toggleMobileMenu, state, isSignedIn } = useTracker();
    const name = state.userProfile?.name?.trim() || 'Guest';
    const subtitle = isSignedIn ? 'Signed in, syncing' : 'Guest, data stays on this device';

    return (
        <header className="h-16 flex items-center justify-between px-6 border-b border-gray-200 dark:border-gray-800 bg-surface-light dark:bg-surface-dark sticky top-0 z-10">
            {/* Mobile Menu Toggle */}
            <button
                onClick={toggleMobileMenu}
                className="md:hidden text-gray-500 dark:text-gray-400 mr-4 p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors"
                aria-label="Toggle menu"
            >
                <span className="material-symbols-outlined">menu</span>
            </button>

            {/* Search */}
            <div className="flex-1 max-w-lg">
                <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 group-focus-within:text-primary transition-colors">
                        <span className="material-symbols-outlined text-[20px]">search</span>
                    </div>
                    <input
                        className="block w-full pl-10 pr-3 py-2 border border-transparent rounded-lg leading-5 bg-gray-100 dark:bg-background-dark text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:bg-white dark:focus:bg-surface-dark-hover focus:ring-1 focus:ring-primary focus:border-primary sm:text-sm transition-all"
                        placeholder="Search topics, exams, or resources..."
                        type="text"
                    />
                </div>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-4 ml-6">
                <Link href="/settings" className="flex items-center gap-3 focus:outline-none" aria-label={`Profile and settings for ${name}`}>
                    <div
                        aria-hidden="true"
                        className="w-10 h-10 rounded-full bg-primary/15 text-primary border-2 border-primary/20 flex items-center justify-center text-sm font-bold"
                    >
                        {initialsOf(name)}
                    </div>
                    <div className="hidden lg:block text-left">
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">{name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{subtitle}</p>
                    </div>
                </Link>
            </div>
        </header>
    );
}
