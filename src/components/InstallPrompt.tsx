'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Icon } from '@/design-kit/ui';
import {
    getDeferredInstall, isRunningInstalled, promptInstall, readInstallState, shouldOfferFloatingPrompt,
    startInstallListener, subscribeInstall, writeInstallState,
} from '@/utils/installPrompt';

/** Delay before the floating offer appears, so it never interrupts the first look at a page. */
export const INSTALL_PROMPT_DELAY_MS = 5000;

/**
 * Floating "Install app" offer. Shown at most until the user answers: "Not now" or installing
 * hides it on this device for good (see src/utils/installPrompt.ts). Settings keeps an
 * "Install app" button for later.
 */
export default function InstallPrompt() {
    const event = useSyncExternalStore(subscribeInstall, getDeferredInstall, () => null);
    const [allowed, setAllowed] = useState(false);
    const [delayPassed, setDelayPassed] = useState(false);

    useEffect(() => {
        startInstallListener();
        // Read after mount: storage and display-mode do not exist on the server.
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of browser-only state
        setAllowed(shouldOfferFloatingPrompt(readInstallState(), isRunningInstalled()));
    }, []);

    useEffect(() => {
        if (!event || !allowed) return;
        const t = setTimeout(() => setDelayPassed(true), INSTALL_PROMPT_DELAY_MS);
        return () => clearTimeout(t);
    }, [event, allowed]);

    if (!event || !allowed || !delayPassed) return null;

    const dismiss = () => {
        writeInstallState('dismissed');
        setAllowed(false);
    };
    const install = async () => {
        setAllowed(false);
        await promptInstall(); // stores 'installed' or 'dismissed'
    };

    return (
        <div
            role="dialog"
            aria-labelledby="install-title"
            aria-describedby="install-desc"
            className="fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 flex flex-col gap-4 rounded-card border border-border bg-surface p-4 shadow-float sm:inset-x-auto sm:bottom-4 sm:right-4 sm:w-96"
        >
            <div className="flex gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-control bg-primary/15 text-primary">
                    <Icon name="download_for_offline" className="text-2xl" />
                </span>
                <div>
                    <h3 id="install-title" className="font-bold text-text">Install app</h3>
                    <p id="install-desc" className="text-sm text-muted">
                        Open Smart Aspirant from your home screen, full screen and offline. You can also install it later from Settings.
                    </p>
                </div>
            </div>
            <div className="flex justify-end gap-2">
                <button
                    type="button"
                    onClick={dismiss}
                    className="min-h-11 rounded-control px-4 text-sm font-medium text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [@media(hover:hover)]:hover:bg-surface-2"
                >
                    Not now
                </button>
                <button
                    type="button"
                    onClick={() => void install()}
                    className="min-h-11 rounded-control bg-primary px-4 text-sm font-medium text-on-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                    Install
                </button>
            </div>
        </div>
    );
}
