'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Icon } from '@/design-kit/ui';
import {
    getDeferredInstall, isRunningInstalled, promptInstall, readInstallState, shouldOfferFloatingPrompt,
    startInstallListener, subscribeInstall, writeInstallState,
} from '@/utils/installPrompt';

/** Delay before the floating offer appears, so it never interrupts the first look at a page. */
export const INSTALL_PROMPT_DELAY_MS = 5000;
const DIALOG_POLL_MS = 1000;

const BENEFITS = [
    { icon: 'touch_app', text: 'Opens in one tap from your home screen' },
    { icon: 'wifi_off', text: 'Works offline: plan, timer and syllabus' },
    { icon: 'fullscreen', text: 'Full screen, without browser bars' },
] as const;

/**
 * Floating "Install app" offer. Shown at most until the user answers: "Maybe later" or installing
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

    // After the delay, wait until no modal dialog (for example the first-visit tour) is open:
    // behind a modal the offer can be neither seen nor tapped.
    useEffect(() => {
        if (!event || !allowed) return;
        let poll: ReturnType<typeof setInterval> | undefined;
        const t = setTimeout(() => {
            const ready = () => !document.querySelector('dialog[open]');
            if (ready()) return setDelayPassed(true);
            poll = setInterval(() => {
                if (!ready()) return;
                clearInterval(poll);
                setDelayPassed(true);
            }, DIALOG_POLL_MS);
        }, INSTALL_PROMPT_DELAY_MS);
        return () => {
            clearTimeout(t);
            if (poll) clearInterval(poll);
        };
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
            className="fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 rounded-card border border-border bg-surface p-4 shadow-float sm:inset-x-auto sm:bottom-4 sm:right-4 sm:w-96 sm:p-5"
        >
            <div className="flex items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-primary text-on-primary">
                    <Icon name="school" className="text-2xl" />
                </span>
                <div className="min-w-0">
                    <h3 id="install-title" className="text-base font-bold leading-6 text-text">Install Smart Aspirant</h3>
                    <p id="install-desc" className="text-sm text-muted">Free, no account. Your data stays on this device.</p>
                </div>
            </div>
            <ul className="mt-3 flex flex-col gap-2" aria-label="What you get">
                {BENEFITS.map((b) => (
                    <li key={b.text} className="flex items-center gap-2 text-sm text-text">
                        <Icon name={b.icon} className="text-xl text-primary" />
                        {b.text}
                    </li>
                ))}
            </ul>
            <div className="mt-4 flex gap-2">
                <button
                    type="button"
                    onClick={dismiss}
                    className="min-h-11 flex-1 rounded-control border border-border bg-surface px-4 text-sm font-semibold text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [@media(hover:hover)]:hover:bg-surface-2"
                >
                    Maybe later
                </button>
                <button
                    type="button"
                    onClick={() => void install()}
                    className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-control bg-primary px-4 text-sm font-semibold text-on-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                    <Icon name="download" className="text-xl" />
                    Install app
                </button>
            </div>
            <p className="mt-3 text-xs text-muted">We will not ask again. You can install any time from Settings.</p>
        </div>
    );
}
