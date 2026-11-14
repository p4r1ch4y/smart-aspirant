'use client';

import { useState, type FormEvent } from 'react';
import { Button, Sheet } from '@/design-kit/ui';
import { toLocalDateKey } from '@/utils/date';
import { checkOptionalDate, errorMessage } from './helpers';
import { Field, INPUT_CLASS } from './ui';

export interface CustomExamSheetProps {
    open: boolean;
    onClose: () => void;
    /** Called with the trimmed name and an optional valid date. Throwing keeps the sheet open and shows the message. */
    onSubmit: (name: string, date: string | null) => Promise<void> | void;
    submitLabel?: string;
}

function CustomExamForm({ onSubmit, onClose, submitLabel }: Omit<CustomExamSheetProps, 'open'>) {
    const [name, setName] = useState('');
    const [date, setDate] = useState('');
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
            await onSubmit(trimmed, checked.value);
            onClose();
        } catch (err) {
            setError(errorMessage(err));
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit} className="space-y-4" noValidate>
            <Field label="Exam name" htmlFor="custom-exam-name" hint="For example, a state PSC or a department exam.">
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
            <div className="flex flex-wrap justify-end gap-2">
                <Button variant="secondary" onClick={onClose}>Cancel</Button>
                <Button type="submit" loading={busy}>{submitLabel ?? 'Create exam'}</Button>
            </div>
        </form>
    );
}

export function CustomExamSheet({ open, onClose, onSubmit, submitLabel }: CustomExamSheetProps) {
    return (
        <Sheet open={open} onClose={onClose} title="Create a custom exam">
            <CustomExamForm onClose={onClose} onSubmit={onSubmit} submitLabel={submitLabel} />
        </Sheet>
    );
}
