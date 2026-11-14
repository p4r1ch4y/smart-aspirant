'use client';

import React, { useState } from 'react';
import { clearGeminiKey, KeyPersistence, normalizeGeminiKey, setGeminiKey } from '@/services/ai/keyStore';
import { useGeminiKey } from '@/services/ai/useGeminiKey';
import { testGeminiKey } from '@/services/geminiService';

type Feedback = { tone: 'ok' | 'error' | 'info'; text: string } | null;

export default function AiKeySettings() {
    const status = useGeminiKey();
    const [input, setInput] = useState('');
    const [persistence, setPersistence] = useState<KeyPersistence>('device');
    const [busy, setBusy] = useState(false);
    const [feedback, setFeedback] = useState<Feedback>(null);

    const handleSave = async () => {
        const key = normalizeGeminiKey(input);
        if (!key) {
            setFeedback({ tone: 'error', text: 'That does not look like an API key. Paste the full key from Google AI Studio.' });
            return;
        }
        setBusy(true);
        setFeedback({ tone: 'info', text: 'Checking the key with Google...' });
        const result = await testGeminiKey(key);
        setBusy(false);
        if (!result.ok) {
            setFeedback({ tone: 'error', text: `Google did not accept this key: ${result.message}` });
            return;
        }
        if (!setGeminiKey(key, persistence)) {
            setFeedback({ tone: 'error', text: 'This browser blocked storage, so the key could not be saved.' });
            return;
        }
        setInput('');
        setFeedback({ tone: 'ok', text: persistence === 'device' ? 'Key saved on this device.' : 'Key saved for this tab only. It is removed when you close the tab.' });
    };

    const handleDelete = () => {
        clearGeminiKey();
        setFeedback({ tone: 'ok', text: 'Key deleted from this browser. To disable it completely, also revoke it in Google AI Studio.' });
    };

    const feedbackColor =
        feedback?.tone === 'ok' ? 'text-emerald-600 dark:text-emerald-400'
            : feedback?.tone === 'error' ? 'text-red-600 dark:text-red-400'
                : 'text-gray-500 dark:text-gray-400';

    return (
        <section id="ai" className="bg-surface-light dark:bg-surface-dark rounded-xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm space-y-5">
            <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">key</span>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">AI features (your own Gemini key)</h3>
            </div>

            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-gray-700 dark:text-gray-200 space-y-2">
                <p className="font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px]">verified_user</span>
                    Your key stays in this browser. We never see it, and it is never stored on our server.
                </p>
                <ul className="list-disc pl-5 space-y-1">
                    <li>AI requests go directly from your browser to Google (generativelanguage.googleapis.com).</li>
                    <li>The key is never included in exports, backups or cloud sync.</li>
                    <li>You can delete it here at any time, and revoke it in Google AI Studio.</li>
                    <li>Google&apos;s free API tier may use your prompts to improve its products. Avoid putting personal details in notes you send to AI.</li>
                    <li>Check it yourself: open your browser&apos;s DevTools, go to the Network tab, and use an AI feature. The key only goes to googleapis.com.</li>
                </ul>
            </div>

            <div className="text-sm text-gray-600 dark:text-gray-300">
                {status.hasKey ? (
                    <p>
                        Key in use: <span className="font-mono">{'•'.repeat(8)}{status.last4}</span>{' '}
                        ({status.persistence === 'session' ? 'this tab only' : 'remembered on this device'})
                    </p>
                ) : (
                    <p>
                        No key set, so AI features are off. Everything else works without one. Get a free key at{' '}
                        <a className="text-primary underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio</a>.
                        Tip: create a separate key used only for this app.
                    </p>
                )}
            </div>

            <div className="flex flex-col gap-3">
                <label htmlFor="gemini-key" className="text-sm font-medium text-gray-700 dark:text-gray-200">
                    {status.hasKey ? 'Replace key' : 'Paste your Gemini API key'}
                </label>
                <input
                    id="gemini-key"
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder="AIza..."
                    className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-background-dark px-3 py-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <fieldset className="flex flex-wrap gap-4 text-sm text-gray-700 dark:text-gray-200">
                    <legend className="sr-only">Where to keep the key</legend>
                    <label className="flex items-center gap-2">
                        <input type="radio" name="persistence" checked={persistence === 'device'} onChange={() => setPersistence('device')} />
                        Remember on this device
                    </label>
                    <label className="flex items-center gap-2">
                        <input type="radio" name="persistence" checked={persistence === 'session'} onChange={() => setPersistence('session')} />
                        This tab only (good for shared computers)
                    </label>
                </fieldset>
                <div className="flex flex-wrap gap-3">
                    <button
                        onClick={handleSave}
                        disabled={busy || input.trim() === ''}
                        className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium disabled:opacity-50"
                    >
                        {busy ? 'Checking...' : 'Test and save'}
                    </button>
                    {status.hasKey && (
                        <button
                            onClick={handleDelete}
                            className="px-4 py-2 rounded-lg border border-red-500/50 text-red-600 dark:text-red-400 text-sm font-medium hover:bg-red-500/10"
                        >
                            Delete key
                        </button>
                    )}
                </div>
                {feedback && <p role="status" className={`text-sm ${feedbackColor}`}>{feedback.text}</p>}
            </div>
        </section>
    );
}
