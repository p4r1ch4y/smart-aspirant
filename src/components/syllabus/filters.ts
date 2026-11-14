import type { Paper, Subject, Topic } from '@/domain/exam/schema';

/** True when the query matches the topic name or any subtopic (case-insensitive). */
export function topicMatches(topic: Topic, query: string): boolean {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return topic.name.toLowerCase().includes(q) || topic.subtopics.some(s => s.toLowerCase().includes(q));
}

/** Other exams (by id) that share any tag with this topic. */
export function otherExamsFor(topic: Topic, shared: ReadonlyMap<string, string[]>, examId: string): string[] {
    const out = new Set<string>();
    for (const tag of topic.tags) for (const id of shared.get(tag) ?? []) if (id !== examId) out.add(id);
    return [...out];
}

export interface ViewSubject {
    subject: Subject;
    topics: Topic[];
}

export interface ViewPaper {
    paper: Paper;
    subjects: ViewSubject[];
    /** Unique topic ids in this paper (after filtering). */
    topicIds: string[];
}

/** Applies the search and shared filters to one paper. */
export function viewPaper(
    paper: Paper,
    opts: { query: string; sharedOnly: boolean; shared: ReadonlyMap<string, string[]>; examId: string },
): ViewPaper {
    const filtering = opts.query.trim() !== '' || opts.sharedOnly;
    const subjects: ViewSubject[] = [];
    const ids = new Set<string>();
    for (const subject of paper.subjects) {
        const topics = subject.topics.filter(
            t => topicMatches(t, opts.query) && (!opts.sharedOnly || otherExamsFor(t, opts.shared, opts.examId).length > 0),
        );
        // Without filters keep topic-less subjects so section names stay visible.
        if (topics.length > 0 || !filtering) subjects.push({ subject, topics });
        for (const t of topics) ids.add(t.id);
    }
    return { paper, subjects, topicIds: [...ids] };
}

