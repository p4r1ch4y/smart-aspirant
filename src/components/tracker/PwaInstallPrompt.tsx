
import React, { useState, useEffect } from 'react';
import { Button } from './Button';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform?: string }>;
}

export const PwaInstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      // Update UI notify the user they can install the PWA
      setIsVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    // Show the install prompt
    deferredPrompt.prompt();
    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      console.log('User accepted the install prompt');
      setDeferredPrompt(null);
      setIsVisible(false);
    } else {
      console.log('User dismissed the install prompt');
    }
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 animate-slide-up md:left-auto md:right-8 md:w-80">
      <div className="bg-slate-900 border border-slate-700 p-4 rounded-xl shadow-2xl flex flex-col gap-3 relative overflow-hidden">
        {/* Shine effect */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-indigo-500 to-transparent opacity-50"></div>
        
        <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg shrink-0">
                A
            </div>
            <div>
                <h4 className="font-bold text-slate-100 text-sm">Install App</h4>
                <p className="text-xs text-slate-400 leading-snug">
                    Add to home screen for full-screen focus mode and offline access.
                </p>
            </div>
        </div>
        
        <div className="flex gap-2 justify-end mt-1">
          <button 
            onClick={() => setIsVisible(false)}
            className="px-3 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-300 transition-colors"
          >
            Not Now
          </button>
          <Button onClick={handleInstall} className="text-xs px-4 py-1.5 h-auto min-h-0">
            Install
          </Button>
        </div>
      </div>
    </div>
  );
};
