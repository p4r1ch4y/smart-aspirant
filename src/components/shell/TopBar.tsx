'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTracker } from '@/context/TrackerContext';
import { useSetting } from '@/db';
import { FOCUS_RING } from '@/design-kit/ui';
import { QuickLinksButton } from '@/components/quicklinks/QuickLinksButton';
import { ExamSwitcher } from './ExamSwitcher';
import { initialsOf, titleForPath } from './navConfig';

export function TopBar() {
    const pathname = usePathname();
    const { state } = useTracker();
    const settingName = useSetting<string>('profile.name', '');
    const name = settingName?.trim() || state.userProfile?.name?.trim() || 'Guest';

    return (
        <header className="sticky top-0 z-30 border-b border-border bg-surface pt-[env(safe-area-inset-top)]">
            <div className="flex min-h-14 items-center gap-2 px-4 sm:px-6 xl:px-8">
                <p className="min-w-0 flex-1 truncate text-xl font-bold leading-7">{titleForPath(pathname)}</p>
                <ExamSwitcher />
                <QuickLinksButton />
                <Link
                    href="/settings"
                    aria-label={`${name}, open settings`}
                    className={`flex size-11 shrink-0 items-center justify-center rounded-full ${FOCUS_RING}`}
                >
                    <span
                        aria-hidden="true"
                        className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-on-primary"
                    >
                        {initialsOf(name)}
                    </span>
                </Link>
            </div>
        </header>
    );
}
