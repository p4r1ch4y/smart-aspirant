'use client';

import { useId, useState } from 'react';
import { Button, Card, CardHeader, useToast } from '@/design-kit/ui';
import { logSession } from '@/db';
import { EMPTY_PICKER, type PickerValue } from './picker';
import { StudyPicker } from './StudyPicker';
import { FIELD, LABEL } from './styles';
import { parseMinutesInput } from './timer';

export function ManualLog({ initial }: { initial: PickerValue }) {
    const toast = useToast();
    const ids = useId();
    const [touched, setTouched] = useState<PickerValue | null>(null);
    const value = touched ?? initial;
    const [minutes, setMinutes] = useState('');
    const [note, setNote] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        const min = parseMinutesInput(minutes);
        if (min === null) {
            setError('Enter whole minutes from 1 to 720.');
            return;
        }
        if (!value.topicId && !value.label.trim()) {
            setError('Pick a topic or type a label.');
            return;
        }
        setError('');
        setBusy(true);
        try {
            await logSession({
                minutes: min,
                examId: value.examId,
                subjectId: value.subjectId,
                topicId: value.topicId,
                label: value.label,
                note,
                source: 'manual',
            });
            setMinutes('');
            setNote('');
            setTouched({ ...EMPTY_PICKER, examId: value.examId });
            toast.show(`Logged ${min} min.`, 'success');
        } catch (err) {
            toast.show(err instanceof Error ? err.message : 'Could not log the session.', 'danger');
        } finally {
            setBusy(false);
        }
    };

    return (
        <Card>
            <CardHeader title="Log time manually" />
            <form onSubmit={e => void submit(e)} className="space-y-3" noValidate>
                <StudyPicker value={value} onChange={setTouched} />
                <div>
                    <label htmlFor={`${ids}-min`} className={LABEL}>Minutes (1 to 720)</label>
                    <input
                        id={`${ids}-min`}
                        className={FIELD}
                        inputMode="numeric"
                        autoComplete="off"
                        value={minutes}
                        onChange={e => setMinutes(e.target.value)}
                        aria-invalid={error ? true : undefined}
                    />
                </div>
                <div>
                    <label htmlFor={`${ids}-note`} className={LABEL}>Note (optional)</label>
                    <input id={`${ids}-note`} className={FIELD} value={note} maxLength={300} onChange={e => setNote(e.target.value)} />
                </div>
                {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
                <Button type="submit" variant="secondary" icon="add" loading={busy} className="w-full sm:w-auto">
                    Log session
                </Button>
            </form>
        </Card>
    );
}
