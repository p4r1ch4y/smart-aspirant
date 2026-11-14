'use client';

import { useId, useMemo } from 'react';
import { useTargetPacks } from '@/components/syllabus/useTargetPacks';
import { useTargets } from '@/db';
import { flattenTopics } from '@/domain/exam/selectors';
import { EMPTY_PICKER, subjectOptions, topicOptions, type PickerValue } from './picker';
import { FIELD, LABEL } from './styles';

export interface StudyPickerProps {
    value: PickerValue;
    onChange: (v: PickerValue) => void;
    disabled?: boolean;
}

/** Exam (from targets), then subject, then topic, or a free-text label. */
export function StudyPicker({ value, onChange, disabled }: StudyPickerProps) {
    const targets = useTargets();
    const packs = useTargetPacks(targets);
    const ids = useId();
    const pack = value.examId ? (packs.get(value.examId) ?? null) : null;
    const flat = useMemo(() => (pack ? flattenTopics(pack) : []), [pack]);
    const subjects = useMemo(() => subjectOptions(flat), [flat]);
    const topics = useMemo(() => topicOptions(flat, value.subjectId), [flat, value.subjectId]);
    const sectionsOnly = pack !== null && flat.length === 0;

    return (
        <div className="grid gap-3 sm:grid-cols-2">
            <div>
                <label htmlFor={`${ids}-exam`} className={LABEL}>Exam</label>
                <select
                    id={`${ids}-exam`}
                    className={FIELD}
                    disabled={disabled}
                    value={value.examId ?? ''}
                    onChange={e => onChange({ ...value, examId: e.target.value || null, subjectId: null, topicId: null })}
                >
                    <option value="">No exam</option>
                    {(targets ?? []).map(t => (
                        <option key={t.id} value={t.examId}>
                            {packs.get(t.examId)?.shortName ?? t.examId}
                        </option>
                    ))}
                </select>
            </div>
            <div>
                <label htmlFor={`${ids}-subject`} className={LABEL}>Subject</label>
                <select
                    id={`${ids}-subject`}
                    className={FIELD}
                    disabled={disabled || subjects.length === 0}
                    value={value.subjectId ?? ''}
                    onChange={e => onChange({ ...value, subjectId: e.target.value || null, topicId: null })}
                >
                    <option value="">Any subject</option>
                    {subjects.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                </select>
            </div>
            <div className="sm:col-span-2">
                <label htmlFor={`${ids}-topic`} className={LABEL}>Topic</label>
                <select
                    id={`${ids}-topic`}
                    className={FIELD}
                    disabled={disabled || topics.length === 0}
                    value={value.topicId ?? ''}
                    onChange={e => onChange({ ...value, topicId: e.target.value || null })}
                >
                    <option value="">{value.subjectId ? 'Any topic' : 'Pick a subject first'}</option>
                    {topics.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                </select>
                {sectionsOnly ? (
                    <p className="mt-1 text-xs text-muted">The official notice lists sections only, so use a label below.</p>
                ) : null}
            </div>
            <div className="sm:col-span-2">
                <label htmlFor={`${ids}-label`} className={LABEL}>Label (optional)</label>
                <input
                    id={`${ids}-label`}
                    className={FIELD}
                    disabled={disabled}
                    value={value.label}
                    maxLength={120}
                    placeholder="For example: Mock test review"
                    onChange={e => onChange({ ...value, label: e.target.value })}
                />
            </div>
        </div>
    );
}

export { EMPTY_PICKER };
