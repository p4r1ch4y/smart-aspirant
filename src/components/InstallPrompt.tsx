'use client';

import React, { useState, useEffect } from 'react';

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform?: string }>;
}

export default function InstallPrompt() {
    const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
    const [showPrompt, setShowPrompt] = useState(false);

    useEffect(() => {
        // Only show if not already installed and PWA criteria met
        const handler = (e: Event) => {
            e.preventDefault();
            setDeferredPrompt(e as BeforeInstallPromptEvent);
            // Prompt after a delay to not be intrusive
            setTimeout(() => setShowPrompt(true), 5000);
        };

        window.addEventListener('beforeinstallprompt', handler);

        return () => window.removeEventListener('beforeinstallprompt', handler);
    }, []);

    const handleInstallClick = () => {
        if (!deferredPrompt) return;

        deferredPrompt.prompt();

        deferredPrompt.userChoice.then((choiceResult: { outcome: string }) => {
            if (choiceResult.outcome === 'accepted') {
                console.log('User accepted the install prompt');
            } else {
                console.log('User dismissed the install prompt');
            }
            setDeferredPrompt(null);
            setShowPrompt(false);
        });
    };

    const handleDismiss = () => {
        setShowPrompt(false);
    };

    if (!showPrompt) return null;

    return (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 bg-surface border border-border rounded-card shadow-float p-4 flex flex-col gap-4 z-50 animate-fade-in-up">
            <div className="flex gap-4">
                <div className="w-12 h-12 bg-primary/15 rounded-control flex items-center justify-center text-primary flex-shrink-0">
                    <span className="material-symbols-outlined text-2xl">download_for_offline</span>
                </div>
                <div>
                    <h3 className="font-bold text-text">Install App</h3>
                    <p className="text-sm text-muted">Install Smart Aspirant for a better experience, offline access, and full screen mode.</p>
                </div>
            </div>
            <div className="flex gap-2 justify-end">
                <button
                    onClick={handleDismiss}
                    className="px-4 py-2 text-sm font-medium text-muted hover:bg-surface-2 rounded-control transition-colors"
                >
                    Not Now
                </button>
                <button
                    onClick={handleInstallClick}
                    className="px-4 py-2 text-sm font-medium text-on-primary bg-primary rounded-control transition-all"
                >
                    Install
                </button>
            </div>
        </div>
    );
}
