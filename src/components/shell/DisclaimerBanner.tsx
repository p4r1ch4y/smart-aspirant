'use client';

import Link from 'next/link';
import { setSetting, useSetting } from '@/db';
import { FOCUS_RING, Icon, IconButton, cx } from '@/design-kit/ui';

const DISMISSED_KEY = 'ui.disclaimerDismissed';

/** One-time, dismissible notice. The dismissal is stored on the device so it does not return on every visit. */
export function DisclaimerBanner() {
    const dismissed = useSetting<boolean>(DISMISSED_KEY, false);
    // undefined while the stored value loads: render nothing to avoid a flash.
    if (dismissed !== false) return null;

    return (
        <div role="note" aria-label="Disclaimer" className="mb-4 flex items-start gap-3 rounded-card border border-border bg-surface-2 p-3 sm:p-4">
            <Icon name="info" className="mt-0.5 text-xl text-primary" />
            <div className="min-w-0 flex-1">
                <p className="text-sm leading-6 text-text">
                    Smart Aspirant is an independent hobby project. It is not made by, or connected to, any government body or exam
                    authority. Resources come from public, free sources.
                </p>
                <Link
                    href="/disclaimer"
                    className={cx('inline-flex min-h-11 items-center rounded-sm text-sm font-semibold text-primary underline underline-offset-2', FOCUS_RING)}
                >
                    Read the disclaimer
                </Link>
            </div>
            <IconButton
                icon="close"
                aria-label="Dismiss disclaimer"
                onClick={() => void setSetting(DISMISSED_KEY, true)}
                className="-m-1"
            />
        </div>
    );
}
