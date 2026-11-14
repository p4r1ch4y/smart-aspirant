'use client';

import { useState } from 'react';
import { Button, Card, CardHeader, Icon, useToast } from '@/design-kit/ui';
import { Field, INPUT_CLASS } from '@/components/exams/ui';
import { setSetting, useExamPack, useSetting, useTargets } from '@/db';
import { nextExamDate } from '@/domain/exam/selectors';
import { formatDateKey } from '@/domain/planner/profileBridge';
import { toLocalDateKey } from '@/utils/date';
import type { Target } from '@/db/types';

function ExamRow({ target }: { target: Target }) {
    const pack = useExamPack(target.examId);
    const next = pack === undefined ? null : nextExamDate(target, pack, toLocalDateKey());
    const when = next ? `${next.stageShortName ? `${next.stageShortName}, ` : ''}${formatDateKey(next.date)}` : 'No exam date set';
    return (
        <div className="flex min-h-14 items-center gap-3 px-1 py-2">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-surface-2 text-primary">
                <Icon name="school" className="text-xl" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block truncate text-base font-medium text-text">{pack?.shortName ?? target.examId}</span>
                <span className="block truncate text-sm text-muted">{when}</span>
            </span>
        </div>
    );
}

/** Settings section: the name used everywhere, plus a read-only view of the user's exams. */
export default function ProfileSettings() {
    const saved = useSetting<string>('profile.name', '');
    const targets = useTargets();
    const toast = useToast();
    const [draft, setDraft] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    const value = draft ?? saved ?? '';
    const dirty = draft !== null && draft.trim() !== (saved ?? '').trim();

    async function save() {
        setSaving(true);
        try {
            await setSetting('profile.name', value.trim());
            setDraft(null);
            toast.show('Name saved', 'success');
        } catch {
            toast.show('Could not save your name. Storage may be blocked in this browser.', 'danger');
        } finally {
            setSaving(false);
        }
    }

    return (
        <Card id="profile" className="space-y-5">
            <CardHeader title="Profile" />
            <form
                className="space-y-3"
                onSubmit={e => {
                    e.preventDefault();
                    if (dirty) void save();
                }}
            >
                <Field label="Your name" htmlFor="profile-name" hint="Shown across the app and used by the adaptive planner.">
                    <input
                        id="profile-name"
                        className={INPUT_CLASS}
                        value={value}
                        maxLength={60}
                        autoComplete="given-name"
                        onChange={e => setDraft(e.target.value)}
                    />
                </Field>
                <Button type="submit" disabled={!dirty} loading={saving}>Save name</Button>
            </form>

            <div>
                <CardHeader
                    title="Your exams"
                    action={<Button href="/exams" variant="secondary">Manage exams</Button>}
                />
                {targets === undefined ? null : targets.length === 0 ? (
                    <p className="text-base text-muted">No exams yet. Add one under Manage exams.</p>
                ) : (
                    <ul className="space-y-1">
                        {targets.map(t => (
                            <li key={t.id}><ExamRow target={t} /></li>
                        ))}
                    </ul>
                )}
            </div>
        </Card>
    );
}
