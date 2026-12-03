'use client';

import { useState, type FormEvent } from 'react';
import { Field, INPUT_CLASS } from '@/components/exams/ui';
import { Button, Icon, IconButton, Sheet, cx } from '@/design-kit/ui';
import {
    getGeminiKey,
    normalizeGeminiKey,
    setGeminiKey,
    type KeyPersistence,
} from '@/services/ai/keyStore';
import { useGeminiKey } from '@/services/ai/useGeminiKey';
import { testGeminiKeyWithPrompt, type GeminiKeyTestResult } from '@/services/geminiService';

export interface AiKeyTestModalProps {
    open: boolean;
    onClose: () => void;
    onSaved?: () => void;
}

const DEFAULT_PROMPT = 'Hi! Reply in one short sentence to confirm my Gemini API key is working.';

export function AiKeyTestModal({ open, onClose, onSaved }: AiKeyTestModalProps) {
    return (
        <Sheet open={open} onClose={onClose} title="Test & configure Gemini API key">
            <ModalBody onClose={onClose} onSaved={onSaved} />
        </Sheet>
    );
}

function ModalBody({ onClose, onSaved }: { onClose: () => void; onSaved?: () => void }) {
    const status = useGeminiKey();
    const [keyInput, setKeyInput] = useState('');
    const [showKey, setShowKey] = useState(false);
    const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
    const [persistence, setPersistence] = useState<KeyPersistence>(status.persistence ?? 'device');
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState<GeminiKeyTestResult | null>(null);
    const [testedKey, setTestedKey] = useState<string | null>(null);
    const [savedMsg, setSavedMsg] = useState<string | null>(null);

    const resolveKeyToTest = (): string | null => {
        if (keyInput.trim()) return normalizeGeminiKey(keyInput);
        return getGeminiKey();
    };

    const runTest = async (e?: FormEvent) => {
        e?.preventDefault();
        setSavedMsg(null);
        const targetKey = resolveKeyToTest();
        if (!targetKey) {
            setResult({
                ok: false,
                message: keyInput.trim()
                    ? 'That does not look like a valid API key. Paste your full key from Google AI Studio.'
                    : 'Paste a Gemini API key first (your .env file stays on the server and is not sent to the browser).',
            });
            return;
        }
        setBusy(true);
        setResult(null);
        const res = await testGeminiKeyWithPrompt(targetKey, prompt);
        setBusy(false);
        setResult(res);
        setTestedKey(res.ok || res.transient ? targetKey : null);
    };

    const saveTestedKey = () => {
        if (!testedKey) return;
        if (!setGeminiKey(testedKey, persistence)) {
            setResult({ ok: false, message: 'Browser storage is blocked, so the key could not be saved.' });
            return;
        }
        setKeyInput('');
        setSavedMsg(
            persistence === 'device'
                ? 'Key saved on this device. AI planning is now active.'
                : 'Key saved for this browser tab.',
        );
        onSaved?.();
    };

    return (
        <div className="space-y-4">
            <p className="text-sm leading-6 text-muted">
                Smart Aspirant runs AI calls straight from your browser using your own Gemini key.
                Note: server <code className="rounded bg-surface-2 px-1 py-0.5 text-xs">.env</code> keys are never exposed to the browser, so paste your key here to activate AI features.
            </p>

            {status.hasKey ? (
                <div className="flex items-center justify-between gap-2 rounded-control border border-border bg-surface-2 px-3 py-2 text-sm">
                    <span className="text-text">
                        Saved key: <span className="font-mono font-semibold">{'•'.repeat(8)}{status.last4}</span>
                    </span>
                    <span className="text-xs text-muted">
                        Leave input blank to test saved key
                    </span>
                </div>
            ) : null}

            <form onSubmit={e => void runTest(e)} className="space-y-4">
                <Field label={status.hasKey ? 'New Gemini API key (optional)' : 'Gemini API key'} htmlFor="modal-gemini-key">
                    <div className="flex items-center gap-2">
                        <input
                            id="modal-gemini-key"
                            type={showKey ? 'text' : 'password'}
                            autoComplete="off"
                            spellCheck={false}
                            value={keyInput}
                            onChange={e => {
                                setKeyInput(e.target.value);
                                setSavedMsg(null);
                            }}
                            placeholder={status.hasKey ? 'Leave blank to test saved key, or paste new key...' : 'AIza... or AQ.Ab...'}
                            className={cx(INPUT_CLASS, 'flex-1 font-mono')}
                        />
                        <IconButton
                            icon={showKey ? 'visibility_off' : 'visibility'}
                            aria-label={showKey ? 'Hide API key' : 'Show API key'}
                            onClick={() => setShowKey(v => !v)}
                        />
                    </div>
                </Field>

                <Field label="Test message" htmlFor="modal-gemini-prompt">
                    <input
                        id="modal-gemini-prompt"
                        type="text"
                        value={prompt}
                        onChange={e => setPrompt(e.target.value)}
                        className={INPUT_CLASS}
                    />
                </Field>

                <div className="flex flex-wrap items-center gap-2">
                    <Button type="submit" icon="bolt" loading={busy} disabled={busy}>
                        {busy ? 'Testing with Gemini...' : 'Test key ("Hi")'}
                    </Button>
                    <Button
                        href="https://aistudio.google.com/apikey"
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="ghost"
                        icon="open_in_new"
                    >
                        Get free key
                    </Button>
                </div>
            </form>

            {result ? (
                result.ok ? (
                    <div role="status" className="space-y-3 rounded-card border border-success/40 bg-success/10 p-4">
                        <div className="flex items-center gap-2">
                            <Icon name="check_circle" className="text-xl text-success" />
                            <p className="text-sm font-bold text-text">
                                Key is valid and working ({result.model})
                            </p>
                        </div>
                        <div className="rounded-control border border-border bg-surface p-3 text-sm text-text">
                            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">AI response</p>
                            <p className="whitespace-pre-wrap">{result.reply}</p>
                        </div>

                        {testedKey && testedKey !== getGeminiKey() ? (
                            <div className="space-y-2 pt-1">
                                <div className="flex flex-wrap gap-3 text-sm">
                                    <label className="inline-flex cursor-pointer items-center gap-2">
                                        <input
                                            type="radio"
                                            name="modal-persistence"
                                            checked={persistence === 'device'}
                                            onChange={() => setPersistence('device')}
                                        />
                                        Remember on device
                                    </label>
                                    <label className="inline-flex cursor-pointer items-center gap-2">
                                        <input
                                            type="radio"
                                            name="modal-persistence"
                                            checked={persistence === 'session'}
                                            onChange={() => setPersistence('session')}
                                        />
                                        This tab only
                                    </label>
                                </div>
                                <Button icon="save" className="w-full" onClick={saveTestedKey}>
                                    Save key & enable AI features
                                </Button>
                            </div>
                        ) : null}
                    </div>
                ) : (
                    <div
                        role="alert"
                        className={cx(
                            'space-y-3 rounded-card border p-4 text-sm text-text',
                            result.transient ? 'border-warning/40 bg-warning/10' : 'border-danger/40 bg-danger/10',
                        )}
                    >
                        <div className="flex items-start gap-2">
                            <Icon name={result.transient ? 'schedule' : 'error'} className={cx('mt-0.5 text-xl', result.transient ? 'text-warning' : 'text-danger')} />
                            <div className="space-y-1">
                                <p className="font-bold">
                                    {result.transient ? 'Key reached Google, but Gemini is temporarily busy' : 'Test failed'}
                                </p>
                                <p className="break-words text-muted">{result.message}</p>
                            </div>
                        </div>
                        {result.transient && testedKey && testedKey !== getGeminiKey() ? (
                            <Button variant="secondary" icon="save" className="w-full" onClick={saveTestedKey}>
                                Save key anyway &amp; retry later
                            </Button>
                        ) : null}
                    </div>
                )
            ) : null}

            {savedMsg ? (
                <div role="status" className="flex items-center justify-between gap-2 rounded-control border border-success/40 bg-success/10 px-3 py-2 text-sm text-text">
                    <span>{savedMsg}</span>
                    <Button variant="secondary" onClick={onClose}>Done</Button>
                </div>
            ) : null}
        </div>
    );
}
