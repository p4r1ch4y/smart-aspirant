'use client';

import { useState, type FormEvent } from 'react';
import type { ExamPack } from '@/domain/exam/schema';
import type { Target } from '@/db/types';
import { removeTarget, updateTarget } from '@/db';
import { Button, Sheet, useToast } from '@/design-kit/ui';
import { toLocalDateKey } from '@/utils/date';
import { checkOptionalDate, cycleYears, errorMessage, parseHours } from './helpers';
import { Field, INPUT_CLASS } from './ui';

interface SheetBase {
    open: boolean;
    onClose: () => void;
    target: Target;
    name: string;
}

function DateForm({ target, pack, onClose }: { target: Target; pack: ExamPack | null; onClose: () => void }) {
    const toast = useToast();
    const today = toLocalDateKey();
    const years = cycleYears(pack);
    const stages = pack?.stages ?? [];
    const [date, setDate] = useState(target.dateOverride ?? '');
    const [year, setYear] = useState(target.cycleYear != null ? String(target.cycleYear) : '');
    const [stage, setStage] = useState(target.stageFocus ?? '');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        // An unchanged past override is allowed to stay; a new value must not be in the past.
        const unchanged = date !== '' && date === target.dateOverride;
        const checked = unchanged ? { ok: true as const, value: date } : checkOptionalDate(date, today);
        if (!checked.ok) {
            setError(checked.error);
            return;
        }
        setBusy(true);
        try {
            await updateTarget(target.id, {
                dateOverride: checked.value,
                cycleYear: year === '' ? null : Number(year),
                stageFocus: stage === '' ? null : stage,
            });
            onClose();
        } catch (err) {
            toast.show(errorMessage(err), 'danger');
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit} className="space-y-4" noValidate>
            <Field
                label="Your exam date"
                htmlFor="target-date"
                hint="Leave empty to follow the official date when there is one."
                error={error}
            >
                <input id="target-date" type="date" className={INPUT_CLASS} min={today} value={date} onChange={e => setDate(e.target.value)} />
            </Field>
            {years.length > 0 ? (
                <Field label="Exam cycle" htmlFor="target-year">
                    <select id="target-year" className={INPUT_CLASS} value={year} onChange={e => setYear(e.target.value)}>
                        <option value="">Nearest upcoming</option>
                        {years.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                </Field>
            ) : null}
            {stages.length > 0 ? (
                <Field label="Stage to count down to" htmlFor="target-stage">
                    <select id="target-stage" className={INPUT_CLASS} value={stage} onChange={e => setStage(e.target.value)}>
                        <option value="">First stage</option>
                        {stages.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                </Field>
            ) : null}
            <div className="flex flex-wrap justify-end gap-2">
                <Button variant="secondary" onClick={onClose}>Cancel</Button>
                <Button type="submit" loading={busy}>Save</Button>
            </div>
        </form>
    );
}

export function ChangeDateSheet({ open, onClose, target, name, pack }: SheetBase & { pack: ExamPack | null }) {
    return (
        <Sheet open={open} onClose={onClose} title={`Change date: ${name}`}>
            <DateForm target={target} pack={pack} onClose={onClose} />
        </Sheet>
    );
}

function HoursForm({ target, onClose }: { target: Target; onClose: () => void }) {
    const toast = useToast();
    const [hours, setHours] = useState(target.weeklyHours != null ? String(target.weeklyHours) : '');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        const parsed = parseHours(hours);
        if (!parsed.ok) {
            setError(parsed.error);
            return;
        }
        setBusy(true);
        try {
            await updateTarget(target.id, { weeklyHours: parsed.value });
            onClose();
        } catch (err) {
            toast.show(errorMessage(err), 'danger');
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit} className="space-y-4" noValidate>
            <Field label="Hours per week" htmlFor="target-hours" hint="Between 0 and 112. Leave empty if unsure." error={error}>
                <input
                    id="target-hours"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={112}
                    step={0.5}
                    className={INPUT_CLASS}
                    value={hours}
                    onChange={e => setHours(e.target.value)}
                />
            </Field>
            <div className="flex flex-wrap justify-end gap-2">
                <Button variant="secondary" onClick={onClose}>Cancel</Button>
                <Button type="submit" loading={busy}>Save</Button>
            </div>
        </form>
    );
}

export function HoursSheet({ open, onClose, target, name }: SheetBase) {
    return (
        <Sheet open={open} onClose={onClose} title={`Weekly hours: ${name}`}>
            <HoursForm target={target} onClose={onClose} />
        </Sheet>
    );
}

function RemoveBody({ target, name, onClose }: { target: Target; name: string; onClose: () => void }) {
    const toast = useToast();
    const [busy, setBusy] = useState(false);
    const confirm = async () => {
        setBusy(true);
        try {
            await removeTarget(target.id);
            onClose();
        } catch (err) {
            toast.show(errorMessage(err), 'danger');
            setBusy(false);
        }
    };
    return (
        <div className="space-y-4">
            <p className="text-base text-text">
                Remove {name} from your exams? Your progress for it is kept, so adding it again brings it back.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
                <Button variant="secondary" onClick={onClose}>Keep it</Button>
                <Button variant="danger" onClick={confirm} loading={busy}>Remove</Button>
            </div>
        </div>
    );
}

export function RemoveSheet({ open, onClose, target, name }: SheetBase) {
    return (
        <Sheet open={open} onClose={onClose} title="Remove exam">
            <RemoveBody target={target} name={name} onClose={onClose} />
        </Sheet>
    );
}
