'use client';

import React, { useState } from 'react';
import { clearGeminiKey, KeyPersistence, normalizeGeminiKey, setGeminiKey } from '@/services/ai/keyStore';
import { useGeminiKey } from '@/services/ai/useGeminiKey';
import { testGeminiKey } from '@/services/geminiService';
import { Field, INPUT_CLASS } from '@/components/exams/ui';
import { Button, Card, Icon, cx } from '@/design-kit/ui';
import { AiKeyTestModal } from './AiKeyTestModal';

type Feedback = { tone: 'ok' | 'error' | 'info'; text: string } | null;

const FEEDBACK_ICON = {
    ok: { name: 'check_circle', color: 'text-success' },
    error: { name: 'error', color: 'text-danger' },
    info: { name: 'info', color: 'text-muted' },
} as const;

/** The whole row is the hit area: the native input fills the label so it is at least 44 px tall. */
function RadioRow({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: React.ReactNode }) {
    return (
        <label className="relative flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-2 text-base text-text hover:bg-surface-2">
            <input
                type="radio"
                name="persistence"
                checked={checked}
                onChange={onChange}
                className="peer absolute inset-0 size-full cursor-pointer appearance-none rounded-control bg-transparent"
            />
            <span
                aria-hidden="true"
                className={cx(
                    'flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-border bg-surface transition-colors',
                    'peer-checked:border-primary peer-checked:bg-primary peer-checked:shadow-[inset_0_0_0_3px_var(--color-surface)]',
                    'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary',
                )}
            />
            <span>{children}</span>
        </label>
    );
}

export default function AiKeySettings() {
    const status = useGeminiKey();
    const [input, setInput] = useState('');
    const [persistence, setPersistence] = useState<KeyPersistence>('device');
    const [busy, setBusy] = useState(false);
    const [feedback, setFeedback] = useState<Feedback>(null);
    const [pendingTransientKey, setPendingTransientKey] = useState<string | null>(null);
    const [testModalOpen, setTestModalOpen] = useState(false);

    const handleSave = async () => {
        const key = normalizeGeminiKey(input);
        if (!key) {
            setFeedback({ tone: 'error', text: 'That does not look like an API key. Paste the full key from Google AI Studio.' });
            return;
        }
        setBusy(true);
        setPendingTransientKey(null);
        setFeedback({ tone: 'info', text: 'Sending test prompt to Gemini...' });
        const result = await testGeminiKey(key);
        setBusy(false);
        if (!result.ok) {
            if (result.transient) {
                setPendingTransientKey(key);
                setFeedback({
                    tone: 'info',
                    text: `Your key reached Google, but Gemini is temporarily busy: ${result.message} You can save it now or retry in a moment.`,
                });
            } else {
                setFeedback({ tone: 'error', text: `Google did not accept this key: ${result.message}` });
            }
            return;
        }
        if (!setGeminiKey(key, persistence)) {
            setFeedback({ tone: 'error', text: 'This browser blocked storage, so the key could not be saved.' });
            return;
        }
        setInput('');
        setPendingTransientKey(null);
        setFeedback({
            tone: 'ok',
            text: `${persistence === 'device' ? 'Key verified and saved on this device.' : 'Key verified and saved for this tab only.'} Gemini reply: "${result.reply}"`,
        });
    };

    const handleSaveAnyway = () => {
        if (!pendingTransientKey) return;
        if (!setGeminiKey(pendingTransientKey, persistence)) {
            setFeedback({ tone: 'error', text: 'This browser blocked storage, so the key could not be saved.' });
            return;
        }
        setInput('');
        setPendingTransientKey(null);
        setFeedback({
            tone: 'ok',
            text: persistence === 'device' ? 'Key saved on this device.' : 'Key saved for this tab only.',
        });
    };

    const handleDelete = () => {
        clearGeminiKey();
        setFeedback({ tone: 'ok', text: 'Key deleted from this browser. To disable it completely, also revoke it in Google AI Studio.' });
    };

    return (
        <Card id="ai" role="region" aria-labelledby="ai-heading" className="space-y-5 p-6 sm:p-6">
            <div className="flex items-center gap-2">
                <Icon name="key" className="text-2xl text-primary" />
                <h3 id="ai-heading" className="text-xl font-bold text-text">AI features (your own Gemini key)</h3>
            </div>

            <div className="space-y-2 rounded-control border border-success/30 bg-success/10 p-4 text-sm text-text">
                <p className="flex items-start gap-2 font-semibold">
                    <Icon name="verified_user" className="text-xl text-success" />
                    <span>Your key stays in this browser. We never see it, and it is never stored on our server.</span>
                </p>
                <ul className="list-disc space-y-1 pl-5">
                    <li>AI requests go directly from your browser to Google (generativelanguage.googleapis.com).</li>
                    <li>The key is never included in exports, backups or cloud sync.</li>
                    <li>You can delete it here at any time, and revoke it in Google AI Studio.</li>
                    <li>Google&apos;s free API tier may use your prompts to improve its products. Avoid putting personal details in notes you send to AI.</li>
                    <li>Check it yourself: open your browser&apos;s DevTools, go to the Network tab, and use an AI feature. The key only goes to googleapis.com.</li>
                </ul>
            </div>

            <div className="space-y-3 text-base text-muted">
                {status.hasKey ? (
                    <p>
                        Key in use: <span className="font-mono text-text">{'•'.repeat(8)}{status.last4}</span>{' '}
                        ({status.persistence === 'session' ? 'this tab only' : 'remembered on this device'})
                    </p>
                ) : (
                    <>
                        <p>
                            No key set, so AI features are off. Everything else works without one.
                            Tip: create a separate key used only for this app.
                        </p>
                        <Button
                            href="https://aistudio.google.com/apikey"
                            target="_blank"
                            rel="noopener noreferrer"
                            variant="secondary"
                            icon="open_in_new"
                        >
                            Get a free key at Google AI Studio
                        </Button>
                    </>
                )}
            </div>

            <div className="flex flex-col gap-3">
                <Field label={status.hasKey ? 'Replace key' : 'Paste your Gemini API key'} htmlFor="gemini-key">
                    <input
                        id="gemini-key"
                        type="password"
                        autoComplete="off"
                        spellCheck={false}
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        placeholder="AIza... or AQ.Ab..."
                        className={cx(INPUT_CLASS, 'font-mono')}
                    />
                </Field>
                <fieldset className="flex flex-col gap-2">
                    <legend className="sr-only">Where to keep the key</legend>
                    <RadioRow checked={persistence === 'device'} onChange={() => setPersistence('device')}>
                        Remember on this device
                    </RadioRow>
                    <RadioRow checked={persistence === 'session'} onChange={() => setPersistence('session')}>
                        This tab only (good for shared computers)
                    </RadioRow>
                </fieldset>
                <div className="flex flex-wrap gap-3">
                    <Button onClick={handleSave} disabled={busy || input.trim() === ''} loading={busy}>
                        {busy ? 'Testing...' : 'Test and save'}
                    </Button>
                    <Button variant="secondary" icon="bolt" onClick={() => setTestModalOpen(true)}>
                        {status.hasKey ? 'Test saved key' : 'Open test modal'}
                    </Button>
                    {pendingTransientKey && (
                        <Button variant="secondary" icon="save" onClick={handleSaveAnyway}>
                            Save key anyway
                        </Button>
                    )}
                    {status.hasKey && (
                        <Button variant="danger" onClick={handleDelete}>
                            Delete key
                        </Button>
                    )}
                </div>
                <div role="status">
                    {feedback && (
                        <p className="flex items-start gap-2 text-sm text-text">
                            <Icon name={FEEDBACK_ICON[feedback.tone].name} className={cx('text-xl', FEEDBACK_ICON[feedback.tone].color)} />
                            <span>{feedback.text}</span>
                        </p>
                    )}
                </div>
            </div>
            <AiKeyTestModal open={testModalOpen} onClose={() => setTestModalOpen(false)} />
        </Card>
    );
}
