import type { FlatTopic } from '@/domain/exam/selectors';

export interface PickerValue {
    examId: string | null;
    subjectId: string | null;
    topicId: string | null;
    label: string;
}

export const EMPTY_PICKER: PickerValue = { examId: null, subjectId: null, topicId: null, label: '' };

/** Unique subjects (by id, first name wins) in pack order. */
export function subjectOptions(flat: readonly FlatTopic[]): { id: string; name: string }[] {
    const seen = new Map<string, string>();
    for (const f of flat) if (!seen.has(f.subjectId)) seen.set(f.subjectId, f.subjectName);
    return [...seen].map(([id, name]) => ({ id, name }));
}

/** Unique topics of one subject. */
export function topicOptions(flat: readonly FlatTopic[], subjectId: string | null): { id: string; name: string }[] {
    if (!subjectId) return [];
    const seen = new Map<string, string>();
    for (const f of flat) if (f.subjectId === subjectId && !seen.has(f.topic.id)) seen.set(f.topic.id, f.topic.name);
    return [...seen].map(([id, name]) => ({ id, name }));
}

/** Resolves ?topic= to its subject. Null when the topic is not in the pack. */
export function resolveTopicParam(flat: readonly FlatTopic[], topicId: string | null): { subjectId: string; topicId: string } | null {
    if (!topicId) return null;
    const hit = flat.find(f => f.topic.id === topicId);
    return hit ? { subjectId: hit.subjectId, topicId: hit.topic.id } : null;
}
