'use client';

import { useState, type FormEvent } from 'react';
import { AiKeyTestModal } from '@/components/settings/AiKeyTestModal';
import { Button, Icon, Sheet } from '@/design-kit/ui';
import { useGeminiKey } from '@/services/ai/useGeminiKey';
import { toLocalDateKey } from '@/utils/date';
import { checkOptionalDate, errorMessage } from './helpers';
import { Field, INPUT_CLASS } from './ui';

export interface CustomExamSubmitOptions {
    researchWithAi: boolean;
}

export interface CustomExamSheetProps {
    open: boolean;
    onClose: () => void;
    /** Called with the trimmed name, optional valid date, and AI research option. */
    onSubmit: (name: string, date: string | null, options?: CustomExamSubmitOptions) => Promise<void> | void;
    submitLabel?: string;
}

function CustomExamForm({ onSubmit, onClose, submitLabel }: Omit<CustomExamSheetProps, 'open'>) {
    const { hasKey } = useGeminiKey();
    const [name, setName] = useState('');
    const [date, setDate] = useState('');
    const [researchWithAi, setResearchWithAi] = useState(hasKey);
    const [keyModalOpen, setKeyModalOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const today = toLocalDateKey();

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        const trimmed = name.trim();
        if (!trimmed) {
            setError('Give your exam a name.');
            return;
        }
        const checked = checkOptionalDate(date, today);
        if (!checked.ok) {
            setError(checked.error);
            return;
        }
        setBusy(true);
        setError(null);
        try {
            await onSubmit(trimmed, checked.value, { researchWithAi: Boolean(hasKey && researchWithAi) });
            onClose();
        } catch (err) {
            setError(errorMessage(err));
            setBusy(false);
        }
    };

    return (
        <>
            <form onSubmit={submit} className="space-y-4" noValidate>
                <Field label="Exam or goal name" htmlFor="custom-exam-name" hint="For example: UPPSC PCS, RAS Prelims, GATE CS, or Data Analyst.">
                    <input
                        id="custom-exam-name"
                        className={INPUT_CLASS}
                        value={name}
                        maxLength={80}
                        autoComplete="off"
                        onChange={e => setName(e.target.value)}
                    />
                </Field>
                <Field label="Exam date (optional)" htmlFor="custom-exam-date" error={error}>
                    <input
                        id="custom-exam-date"
                        type="date"
                        className={INPUT_CLASS}
                        min={today}
                        value={date}
                        onChange={e => setDate(e.target.value)}
                    />
                </Field>

                {hasKey ? (
                    <label className="flex cursor-pointer items-start gap-3 rounded-control border border-border bg-surface-2 p-3 text-sm">
                        <input
                            type="checkbox"
                            className="mt-1 size-4 accent-primary"
                            checked={researchWithAi}
                            onChange={e => setResearchWithAi(e.target.checked)}
                        />
                        <span>
                            <span className="block font-semibold text-text">Review an AI draft of the syllabus and exam pattern</span>
                            <span className="block text-xs text-muted">Uses your Gemini key to suggest stages, papers, topics, and dates. You decide what to save.</span>
                        </span>
                    </label>
                ) : (
                    <div className="space-y-2 rounded-control border border-primary/30 bg-primary/10 p-3 text-sm">
                        <p className="flex items-start gap-2 font-semibold text-text">
                            <Icon name="auto_awesome" className="mt-0.5 text-lg text-primary" />
                            <span>Want Smart Aspirant to fetch the syllabus &amp; details from the web?</span>
                        </p>
                        <p className="text-xs text-muted">
                            Add your Gemini API key to draft stages, subjects, topics, and dates for review.
                        </p>
                        <Button
                            variant="secondary"
                            icon="bolt"
                            onClick={() => setKeyModalOpen(true)}
                        >
                            Add &amp; test free AI key
                        </Button>
                    </div>
                )}

                <div className="flex flex-wrap justify-end gap-2">
                    <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
                    <Button type="submit" loading={busy}>{submitLabel ?? 'Create exam'}</Button>
                </div>
            </form>
            <AiKeyTestModal
                open={keyModalOpen}
                onClose={() => setKeyModalOpen(false)}
                onSaved={() => setResearchWithAi(true)}
            />
        </>
    );
}

export function CustomExamSheet({ open, onClose, onSubmit, submitLabel }: CustomExamSheetProps) {
    return (
        <Sheet open={open} onClose={onClose} title="Create a custom exam">
            <CustomExamForm onClose={onClose} onSubmit={onSubmit} submitLabel={submitLabel} />
        </Sheet>
    );
}
