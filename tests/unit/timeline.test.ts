import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ExamPackSchema, type ExamPack } from '@/domain/exam/schema';
import {
    assignLabelRows,
    buildTimeline,
    daysBadge,
    describeTimeline,
    formatLongDate,
    formatShortDate,
    pickCycle,
    stageDateLine,
    stageDateText,
    topicsPerWeek,
} from '@/domain/exam/timeline';
import type { TopicProgress } from '@/db/types';

const loadPack = (id: string): ExamPack =>
    ExamPackSchema.parse(JSON.parse(readFileSync(join(process.cwd(), 'src/data/exams/packs', `${id}.json`), 'utf8')));

const noTarget = { cycleYear: null, stageFocus: null, dateOverride: null };
const NONE = new Map<string, TopicProgress>();
const doneRow = (topicId: string): TopicProgress => ({
    id: `x:${topicId}`,
    examId: 'x',
    topicId,
    status: 'done',
    confidence: null,
    reviewOn: null,
    updatedAt: 0,
    deletedAt: null,
});
const TODAY = '2026-11-30';

describe('date text', () => {
    it('formats long and short dates without depending on the locale', () => {
        expect(formatLongDate('2027-05-23')).toBe('Sun, 23 May 2027');
        expect(formatShortDate('2027-05-23')).toBe('23 May 2027');
        expect(formatLongDate('not-a-date')).toBe('not-a-date');
    });

    it('words the countdown', () => {
        expect(daysBadge(174)).toBe('in 174 days');
        expect(daysBadge(1)).toBe('in 1 day');
        expect(daysBadge(0)).toBe('Today');
        expect(daysBadge(-3)).toBe('Passed');
    });
});

describe('topicsPerWeek', () => {
    it('divides the remaining topics by whole weeks left, rounding up', () => {
        expect(topicsPerWeek(40, 70)).toBe(4);
        expect(topicsPerWeek(41, 70)).toBe(5);
    });

    it('counts less than a week as one week', () => {
        expect(topicsPerWeek(12, 3)).toBe(12);
    });

    it('is hidden when the date has passed, is today, is unknown, or nothing is left', () => {
        expect(topicsPerWeek(10, -1)).toBeNull();
        expect(topicsPerWeek(10, 0)).toBeNull();
        expect(topicsPerWeek(10, null)).toBeNull();
        expect(topicsPerWeek(0, 30)).toBeNull();
    });
});

describe('assignLabelRows', () => {
    it('keeps far apart labels on one row and staggers close ones', () => {
        expect(assignLabelRows([0, 50, 100])).toEqual([0, 0, 0]);
        expect(assignLabelRows([0, 10, 20])).toEqual([0, 1, 2]);
    });

    it('never uses more rows than allowed', () => {
        const rows = assignLabelRows([0, 1, 2, 3, 4, 5], 26, 3);
        expect(Math.max(...rows)).toBeLessThan(3);
    });
});

describe('buildTimeline with the UPSC CSE pack', () => {
    const pack = loadPack('upsc-cse');

    it('uses only the dates in the pack and puts undated stages last', () => {
        const t = buildTimeline(pack, noTarget, NONE, TODAY);
        expect(t.stages.map(s => [s.stageId, s.date, s.dateKind, s.state])).toEqual([
            ['prelims', '2027-05-23', 'official', 'upcoming'],
            ['mains', '2027-08-20', 'official', 'upcoming'],
            ['interview', null, null, 'undated'],
        ]);
        expect(t.stages[0].daysLeft).toBe(174);
        expect(t.stages[0].cycleYear).toBe(2027);
        expect(t.stages[2].daysLeft).toBeNull();
        expect(t.stages.map(s => s.isNext)).toEqual([true, false, false]);
    });

    it('carries the cycle notes and first source for the caveat block', () => {
        const t = buildTimeline(pack, noTarget, NONE, TODAY);
        expect(t.hasOfficialDates).toBe(true);
        expect(t.cycleYear).toBe(2027);
        expect(t.source?.url).toBe(pack.cycles[0].sources[0].url);
        expect(t.notes).toBe(pack.cycles[0].notes ?? null);
    });

    it('draws a bar from today to the last dated stage with ordered marks', () => {
        const t = buildTimeline(pack, noTarget, NONE, TODAY);
        expect(t.bar?.startKey).toBe(TODAY);
        expect(t.bar?.endKey).toBe('2027-08-20');
        expect(t.bar?.marks.map(m => m.stageId)).toEqual(['prelims', 'mains']);
        expect(t.bar?.marks[1].offsetPct).toBe(100);
        expect(t.bar?.marks[0].offsetPct).toBeGreaterThan(0);
        expect(t.bar?.marks[0].offsetPct).toBeLessThan(100);
        expect(describeTimeline(t)).toContain('Prelims');
        expect(describeTimeline(t)).toContain('Sun, 23 May 2027, in 174 days');
    });

    it('counts topics per stage from progress and derives the pace hint', () => {
        const prelimsTopics = pack.stages[0].papers.flatMap(p => p.subjects.flatMap(s => s.topics.map(x => x.id)));
        const progress = new Map<string, TopicProgress>(
            [...new Set(prelimsTopics)].slice(0, 4).map(id => [id, doneRow(id)]),
        );
        const prelims = buildTimeline(pack, noTarget, progress, TODAY).stages[0];
        expect(prelims.done).toBe(4);
        expect(prelims.total).toBe(prelims.done + prelims.remaining);
        expect(prelims.topicsPerWeek).toBe(topicsPerWeek(prelims.remaining, 174));
        const interview = buildTimeline(pack, noTarget, progress, TODAY).stages[2];
        expect(interview.topicsPerWeek).toBeNull();
    });

    it('marks official dates as passed once they are behind today and drops the bar', () => {
        const t = buildTimeline(pack, noTarget, NONE, '2028-01-01');
        expect(t.stages.filter(s => s.date).every(s => s.state === 'passed')).toBe(true);
        expect(t.stages[0].topicsPerWeek).toBeNull();
        expect(t.bar).toBeNull();
        expect(t.stages.some(s => s.isNext)).toBe(false);
    });

    it('lets the users own date win on the tracked stage and keeps the official date beside it', () => {
        const t = buildTimeline(pack, { cycleYear: null, stageFocus: 'mains', dateOverride: '2027-09-01' }, NONE, TODAY);
        const mains = t.stages.find(s => s.stageId === 'mains');
        expect(mains?.dateKind).toBe('own');
        expect(mains?.date).toBe('2027-09-01');
        expect(mains?.officialDate).toBe('2027-08-20');
        expect(mains?.cycleYear).toBeNull();
        expect(t.stages.find(s => s.stageId === 'prelims')?.dateKind).toBe('official');
    });

    it('puts the own date on the first stage when no stage is tracked', () => {
        const t = buildTimeline(pack, { ...noTarget, dateOverride: '2027-05-23' }, NONE, TODAY);
        const first = t.stages.find(s => s.stageId === 'prelims');
        expect(first?.dateKind).toBe('own');
        expect(first?.officialDate).toBeNull();
    });

    it('ignores an invalid own date instead of inventing one', () => {
        const t = buildTimeline(pack, { ...noTarget, dateOverride: '2027-02-31' }, NONE, TODAY);
        expect(t.stages[0].dateKind).toBe('official');
    });

    it('describes dates for map nodes and lists', () => {
        const [prelims, , interview] = buildTimeline(pack, noTarget, NONE, TODAY).stages;
        expect(stageDateLine(prelims)).toBe('23 May 2027, in 174 days');
        expect(stageDateText(prelims)).toBe('Official date (2027 cycle): Sun, 23 May 2027, in 174 days');
        expect(stageDateLine(interview)).toBeNull();
        expect(stageDateText(interview)).toBe('Date not announced yet');
    });
});

describe('buildTimeline edge cases', () => {
    it('shows every stage as not announced for a pack without cycles', () => {
        const pack = loadPack('ssc-cgl');
        const t = buildTimeline(pack, noTarget, NONE, TODAY);
        expect(t.stages.map(s => s.state)).toEqual(['undated', 'undated']);
        expect(t.bar).toBeNull();
        expect(t.source).toBeNull();
        expect(t.hasOfficialDates).toBe(false);
    });

    it('handles a pack with a single dated stage', () => {
        const pack = loadPack('sbi-po');
        const t = buildTimeline(pack, noTarget, NONE, '2026-01-01');
        expect(t.stages.map(s => s.stageId)).toEqual([
            'phase-ii-main',
            'phase-i-preliminary',
            'phase-iii-psychometric-test-group-exercise-and-interview',
        ]);
        expect(t.bar?.marks).toHaveLength(1);
    });

    it('picks the cycle the target chose, else the soonest upcoming one, else the newest', () => {
        const pack = loadPack('upsc-cse');
        const two: ExamPack = {
            ...pack,
            cycles: [
                { ...pack.cycles[0], year: 2026, stageDates: { prelims: '2026-05-24' } },
                { ...pack.cycles[0], year: 2027, stageDates: { prelims: '2027-05-23' } },
            ],
        };
        expect(pickCycle(two, { cycleYear: 2027 }, TODAY)?.year).toBe(2027);
        expect(pickCycle(two, { cycleYear: null }, TODAY)?.year).toBe(2027);
        expect(pickCycle(two, { cycleYear: null }, '2024-01-01')?.year).toBe(2026);
        expect(pickCycle(two, { cycleYear: null }, '2030-01-01')?.year).toBe(2027);
        expect(pickCycle({ ...pack, cycles: [] }, { cycleYear: 2027 }, TODAY)).toBeNull();
    });

    it('dates a custom exam from the own date alone', () => {
        const custom: ExamPack = {
            ...loadPack('upsc-cse'),
            id: 'custom-1',
            origin: 'custom',
            stages: [{ id: 'exam', name: 'Exam', papers: [] }],
            cycles: [],
            sources: [],
        };
        const t = buildTimeline(custom, { ...noTarget, dateOverride: '2027-03-01' }, NONE, TODAY);
        expect(t.stages).toHaveLength(1);
        expect(t.stages[0].dateKind).toBe('own');
        expect(t.stages[0].total).toBe(0);
        expect(t.source).toBeNull();
    });
});
