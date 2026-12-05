'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useTracker } from '@/context/TrackerContext';
import { useSetting } from '@/db';
import { FOCUS_RING, IconButton } from '@/design-kit/ui';
import { AccountSheet } from './AccountSheet';
import { QuickLinksButton } from '@/components/quicklinks/QuickLinksButton';
import { AllPagesSheet } from './AllPagesSheet';
import { ExamSwitcher } from './ExamSwitcher';
import { TAB_ITEMS, initialsOf, isAnyActive, sectionLabelForPath, titleForPath } from './navConfig';

export function TopBar({ onLogout }: { onLogout: () => void }) {
    const pathname = usePathname();
    const router = useRouter();
    const { state } = useTracker();
    const [allPagesOpen, setAllPagesOpen] = useState(false);
    const [accountOpen, setAccountOpen] = useState(false);
    const settingName = useSetting<string>('profile.name', '');
    const name = settingName?.trim() || state.userProfile?.name?.trim() || 'Guest';
    const section = sectionLabelForPath(pathname);
    // Phones only: pages reached through More have no tab to return to, so offer Back.
    const showBack = !isAnyActive(pathname, TAB_ITEMS) && pathname !== '/dashboard';

    const goBack = () => {
        if (window.history.length > 1) router.back();
        else router.push('/dashboard');
    };

    return (
        <>
        <header className="sticky top-0 z-30 border-b border-border bg-surface pt-[env(safe-area-inset-top)]">
            <div className="flex min-h-14 items-center gap-2 px-4 sm:px-6 xl:px-8">
                {showBack ? (
                    <IconButton icon="arrow_back" aria-label="Go back" onClick={goBack} className="-ml-2 sm:hidden" />
                ) : null}
                <div className="min-w-0 flex-1">
                    {section ? <p className="truncate text-xs font-medium leading-4 text-muted">{section}</p> : null}
                    <p className="truncate text-xl font-bold leading-7">{titleForPath(pathname)}</p>
                </div>
                <div className="hidden sm:block">
                    <ExamSwitcher />
                </div>
                <IconButton
                    icon="apps"
                    aria-label="All pages"
                    aria-haspopup="dialog"
                    aria-expanded={allPagesOpen}
                    title="All pages"
                    onClick={() => setAllPagesOpen(true)}
                />
                <QuickLinksButton />
                <button
                    type="button"
                    onClick={() => setAccountOpen(true)}
                    aria-haspopup="dialog"
                    aria-expanded={accountOpen}
                    aria-label={`${name}, account and settings`}
                    className={`flex size-11 shrink-0 items-center justify-center rounded-full ${FOCUS_RING}`}
                >
                    <span
                        aria-hidden="true"
                        className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-on-primary"
                    >
                        {initialsOf(name)}
                    </span>
                </button>
            </div>
        </header>
        <AllPagesSheet open={allPagesOpen} onClose={() => setAllPagesOpen(false)} />
        <AccountSheet open={accountOpen} onClose={() => setAccountOpen(false)} onLogout={onLogout} name={name} />
        </>
    );
}
