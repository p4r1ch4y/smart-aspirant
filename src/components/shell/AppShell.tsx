'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePublishBottomNav } from '@/design-kit/ui';
import { migratePlannerFromLegacy, runLegacyMigration, useStorageError } from '@/db';
import { useTracker } from '@/context/TrackerContext';
import { BottomTabBar } from './BottomTabBar';
import { LogoutSheet } from './LogoutSheet';
import { MoreSheet } from './MoreSheet';
import { NavRail } from './NavRail';
import { SideNav } from './SideNav';
import { TopBar } from './TopBar';
import { ExamSwitcher } from './ExamSwitcher';
import { DisclaimerBanner } from './DisclaimerBanner';
import { AppFooter } from './AppFooter';
import { MAIN_ID, RouteAnnouncer } from './RouteAnnouncer';
import { WellnessHost } from '@/components/wellness/WellnessHost';

/**
 * Responsive shell. < 640 px: top bar + bottom tab bar (no More: Explore lists everything). 640-1279 px: 80 px rail. >= 1280 px: 256 px sidebar.
 * --bottom-nav-h is the tab bar height on phones (0 elsewhere) so toasts and content clear it.
 */
export function AppShell({ children }: { children: ReactNode }) {
    const { isSignedIn } = useTracker();
    const [moreOpen, setMoreOpen] = useState(false);
    const [logoutOpen, setLogoutOpen] = useState(false);
    const storageError = useStorageError();

    usePublishBottomNav();
    useEffect(() => {
        runLegacyMigration().then(migratePlannerFromLegacy).catch(() => {});
    }, []);

    return (
        <div className="min-h-dvh bg-bg text-text [--bottom-nav-h:3.5rem] sm:[--bottom-nav-h:0px]">
            <a
                href={`#${MAIN_ID}`}
                className="fixed left-4 top-4 z-[100] -translate-y-24 rounded-control bg-primary px-4 py-3 text-base font-semibold text-on-primary focus:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text"
            >
                Skip to main content
            </a>
            <RouteAnnouncer />
            <NavRail onMore={() => setMoreOpen(true)} moreOpen={moreOpen} />
            <SideNav onLogout={() => setLogoutOpen(true)} />
            <div className="flex min-h-dvh min-w-0 flex-col sm:pl-20 xl:pl-64">
                <TopBar onLogout={() => setLogoutOpen(true)} />
                <main
                    id={MAIN_ID}
                    tabIndex={-1}
                    className="mx-auto w-full max-w-[1280px] flex-1 p-4 pb-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom)+1rem)] outline-none sm:p-6 xl:p-8"
                >
                    {storageError ? (
                        <p role="alert" className="mb-4 rounded-control border border-danger/40 bg-danger/10 p-3 text-sm text-text">
                            {storageError}
                        </p>
                    ) : null}
                    {/* Phones: the exam chip lives here so the sticky bar keeps room for the page title. */}
                    <div className="mb-3 sm:hidden">
                        <ExamSwitcher />
                    </div>
                    <DisclaimerBanner />
                    {children}
                    <AppFooter />
                </main>
            </div>
            <WellnessHost />
            <BottomTabBar />
            <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} onLogout={() => setLogoutOpen(true)} />
            {isSignedIn || logoutOpen ? <LogoutSheet open={logoutOpen} onClose={() => setLogoutOpen(false)} /> : null}
        </div>
    );
}
