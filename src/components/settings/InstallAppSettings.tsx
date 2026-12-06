'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Button, Icon } from '@/design-kit/ui';
import { getDeferredInstall, isRunningInstalled, promptInstall, startInstallListener, subscribeInstall } from '@/utils/installPrompt';

/**
 * "Install app" in Settings: the way back after "Not now". Shows only when the browser
 * currently offers installation; says so when the app is already installed.
 */
export function InstallAppSettings() {
    const event = useSyncExternalStore(subscribeInstall, getDeferredInstall, () => null);
    const [installed, setInstalled] = useState(false);

    useEffect(() => {
        startInstallListener();
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of browser-only state
        setInstalled(isRunningInstalled());
    }, []);

    if (!installed && !event) return null;
    return (
        <section aria-labelledby="install-app-heading" className="rounded-card border border-border bg-surface p-6">
            <div className="flex items-center gap-2">
                <Icon name="install_mobile" className="text-2xl text-primary" />
                <h3 id="install-app-heading" className="text-xl font-bold text-text">Install app</h3>
            </div>
            {installed ? (
                <p className="mt-2 text-base text-muted">You are using the installed app.</p>
            ) : (
                <>
                    <p className="mt-2 text-base text-muted">Open Smart Aspirant from your home screen, full screen and offline.</p>
                    <Button className="mt-4" icon="download_for_offline" onClick={() => void promptInstall()}>
                        Install app
                    </Button>
                </>
            )}
        </section>
    );
}
