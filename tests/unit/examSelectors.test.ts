import { describe, expect, it } from 'vitest';
import type { ExamPack } from '@/domain/exam/schema';
import type { TopicProgress } from '@/db/types';
import { flattenTopics, nextExamDate, sharedTopicTags, syllabusProgress } from '@/domain/exam/selectors';

const src = [{ url: 'https://example.gov.in/x', title: 'Notice', accessed: '2026-01-01' }];

function pack(id: string, topics: Array<[string, string[]]>, cycles: ExamPack['cycles'] = []): ExamPack {
    return {
        schemaVersion: 1, id, name: id, shortName: id, body: 'Body', family: 'ssc', officialSite: null,
        stages: [
            { id: 'prelims', name: 'Prelims', papers: [{
                id: 'p1', name: 'Paper 1', marks: null, durationMin: null, questions: null, negativeMarking: null,
                qualifying: false, mode: 'objective',
                subjects: [{ id: 's1', name: 'Subj', topics: topics.map(([tid, tags]) => ({ id: tid, name: tid, tags, subtopics: [] })) }],
            }] },
            { id: 'mains', name: 'Mains', papers: [] },
        ],
        cycles, sources: [], lastVerified: null, origin: 'curated',
    };
}

const cycles: ExamPack['cycles'] = [
    { year: 2026, stageDates: { prelims: '2026-05-01', mains: '2026-09-01' }, sources: src },
    { year: 2027, stageDates: { prelims: '2027-05-01', mains: '2027-09-01' }, sources: src },
];
const base = { cycleYear: null, stageFocus: null, dateOverride: null };
const p = pack('x', [['t1', ['gs.polity']]], cycles);

describe('nextExamDate', () => {
    it('override wins when today or later', () => {
        const r = nextExamDate({ ...base, dateOverride: '2026-12-01' }, p, '2026-11-15');
        expect(r).toMatchObject({ date: '2026-12-01', source: 'override', stageId: 'prelims' });
        expect(nextExamDate({ ...base, dateOverride: '2026-11-15' }, p, '2026-11-15')?.date).toBe('2026-11-15');
    });

    it('ignores a past override and falls to cycles', () => {
        const r = nextExamDate({ ...base, dateOverride: '2026-11-01' }, p, '2026-11-15');
        expect(r).toMatchObject({ date: '2027-05-01', source: 'cycle' });
    });

    it('uses the matching cycleYear and stageFocus', () => {
        const r = nextExamDate({ ...base, cycleYear: 2027, stageFocus: 'mains' }, p, '2026-11-15');
        expect(r).toMatchObject({ date: '2027-09-01', stageId: 'mains', stageName: 'Mains' });
    });

    it('never returns a past date from a chosen cycle', () => {
        expect(nextExamDate({ ...base, cycleYear: 2026 }, p, '2026-11-15')).toBeNull();
    });

    it('picks the earliest upcoming cycle date when no year chosen', () => {
        expect(nextExamDate(base, p, '2026-01-01')?.date).toBe('2026-05-01');
        expect(nextExamDate({ ...base, stageFocus: 'mains' }, p, '2026-06-01')?.date).toBe('2026-09-01');
        // After Prelims passes, an unfocused target advances to Mains in the same cycle.
        expect(nextExamDate(base, p, '2026-06-01')).toMatchObject({ date: '2026-09-01', stageId: 'mains', source: 'cycle' });
    });

    it('moves on to the next stage once an earlier stage has passed', () => {
        // Prelims 2026-05-01 is over; mains 2026-09-01 in the same cycle is next.
        expect(nextExamDate(base, p, '2026-06-01')).toMatchObject({ date: '2026-09-01', stageId: 'mains' });
        expect(nextExamDate({ ...base, cycleYear: 2026 }, p, '2026-06-01')).toMatchObject({ date: '2026-09-01', stageId: 'mains' });
    });

    it('keeps a stage focus strict and does not jump to another stage', () => {
        expect(nextExamDate({ ...base, cycleYear: 2026, stageFocus: 'prelims' }, p, '2026-06-01')).toBeNull();
        expect(nextExamDate({ ...base, stageFocus: 'prelims' }, p, '2026-06-01')?.date).toBe('2027-05-01');
    });

    it('uses stage order to break a tie and accepts dated ids missing from the stage list', () => {
        const tie = pack('t', [], [{ year: 2026, stageDates: { mains: '2026-07-01', prelims: '2026-07-01' }, sources: src }]);
        expect(nextExamDate(base, tie, '2026-06-01')?.stageId).toBe('prelims');
        const extra = pack('e', [], [{ year: 2026, stageDates: { prelims: '2026-01-01', skill: '2026-08-01' }, sources: src }]);
        expect(nextExamDate(base, extra, '2026-06-01')).toMatchObject({ date: '2026-08-01', stageId: 'skill', stageName: 'skill' });
    });

    it('returns null with no pack or no dates', () => {
        expect(nextExamDate(base, null, '2026-11-15')).toBeNull();
        expect(nextExamDate(base, pack('y', []), '2026-11-15')).toBeNull();
    });
});

describe('topics and progress', () => {
    const tp = pack('x', [['a', ['gs.polity']], ['b', []], ['c', []]]);
    const row = (topicId: string, status: TopicProgress['status']): TopicProgress => ({
        id: `x:${topicId}`, examId: 'x', topicId, status, confidence: null, reviewOn: null, updatedAt: 0, deletedAt: null,
    });

    it('flattens with context', () => {
        const flat = flattenTopics(tp);
        expect(flat).toHaveLength(3);
        expect(flat[0]).toMatchObject({ stageId: 'prelims', paperId: 'p1', subjectId: 's1', subjectName: 'Subj' });
    });

    it('computes progress', () => {
        const m = new Map([['a', row('a', 'done')], ['b', row('b', 'in-progress')]]);
        expect(syllabusProgress(tp, m)).toEqual({ total: 3, done: 1, inProgress: 1, percent: 33 });
        expect(syllabusProgress(pack('e', []), new Map())).toEqual({ total: 0, done: 0, inProgress: 0, percent: 0 });
    });

    it('finds tags shared by 2+ packs', () => {
        const a = pack('a', [['t1', ['gs.polity', 'gs.history']]]);
        const b = pack('b', [['t2', ['gs.polity']]]);
        const c = pack('c', [['t3', ['gs.polity']]]);
        const shared = sharedTopicTags([a, b, c]);
        expect([...shared.keys()]).toEqual(['gs.polity']);
        expect(shared.get('gs.polity')).toEqual(['a', 'b', 'c']);
    });
});
