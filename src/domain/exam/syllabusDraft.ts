import type { ExamPack } from './schema';
import { newId } from '@/utils/id';

function nameKey(name: string) {
    return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

function mergeNamed<T extends { name: string }>(
    existing: readonly T[],
    suggestions: readonly T[],
    add: (value: T) => T,
    fill: (saved: T, suggested: T) => T,
): T[] {
    const merged = [...existing];
    for (const suggestion of suggestions) {
        const key = nameKey(suggestion.name);
        const index = merged.findIndex(item => nameKey(item.name) === key);
        if (index === -1) merged.push(fill(add(suggestion), suggestion));
        else merged[index] = fill(merged[index], suggestion);
    }
    return merged;
}

/** Match only within the same branch. Never reuse an AI topic id or replace a saved topic. */
export function mergeResearchDraft(saved: ExamPack, suggested: ExamPack): ExamPack {
    const freshId = () => newId();
    const stages = saved.stages.length === 1 && saved.stages[0].id === 'exam' &&
        saved.stages[0].name === 'Exam' && saved.stages[0].papers.length === 0 &&
        saved.cycles.length === 0 && suggested.stages.some(stage => stage.papers.length > 0)
        ? [] : saved.stages;

    return {
        ...saved,
        body: saved.body === 'Custom' ? suggested.body : saved.body,
        officialSite: saved.officialSite ?? suggested.officialSite,
        origin: 'researched',
        lastVerified: null,
        sources: [...new Map([...suggested.sources, ...saved.sources].map(source => [source.url, source])).values()],
        stages: mergeNamed(stages, suggested.stages, stage => ({ ...stage, id: freshId(), papers: [] }), (stage, next) => ({
            ...stage,
            papers: mergeNamed(stage.papers, next.papers, paper => ({ ...paper, id: freshId(), subjects: [] }), (paper, proposal) => ({
                ...paper,
                marks: paper.marks ?? proposal.marks,
                durationMin: paper.durationMin ?? proposal.durationMin,
                questions: paper.questions ?? proposal.questions,
                negativeMarking: paper.negativeMarking ?? proposal.negativeMarking,
                subjects: mergeNamed(paper.subjects, proposal.subjects, subject => ({ ...subject, id: freshId(), topics: [] }), (subject, candidate) => ({
                    ...subject,
                    topics: mergeNamed(subject.topics, candidate.topics, topic => ({ ...topic, id: freshId() }), (topic, draft) => {
                        const seen = new Set(topic.subtopics.map(nameKey));
                        const subtopics = [...topic.subtopics];
                        for (const name of draft.subtopics) {
                            const key = nameKey(name);
                            if (seen.has(key)) continue;
                            seen.add(key);
                            subtopics.push(name);
                        }
                        return { ...topic, subtopics };
                    }),
                })),
            })),
        })),
    };
}
