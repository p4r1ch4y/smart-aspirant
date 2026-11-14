import { describe, expect, it } from 'vitest';
import {
    displaySeconds, elapsedMs, formatClock, formatMinutes, parseMinutesInput, parseTimerState, pauseTimer,
    remainingMs, resumeTimer, ringFraction, serializeTimer, sessionMinutes, startTimer,
} from '@/components/focus/timer';
import { resolveTopicParam, subjectOptions, topicOptions } from '@/components/focus/picker';
import { ExamPackSchema } from '@/domain/exam/schema';
import { flattenTopics } from '@/domain/exam/selectors';

const ctx = { examId: 'e', subjectId: null, topicId: null, label: 'x' };
const MIN = 60_000;

describe('timer math', () => {
    it('subtracts paused time from elapsed', () => {
        let s = startTimer(1_000, 'free', null, ctx);
        expect(elapsedMs(s, 1_000 + 10 * MIN)).toBe(10 * MIN);
        s = pauseTimer(s, 1_000 + 10 * MIN);
        expect(elapsedMs(s, 1_000 + 99 * MIN)).toBe(10 * MIN);
        s = resumeTimer(s, 1_000 + 15 * MIN);
        expect(s.pausedTotalMs).toBe(5 * MIN);
        expect(elapsedMs(s, 1_000 + 20 * MIN)).toBe(15 * MIN);
    });
    it('pause and resume are idempotent', () => {
        const s = startTimer(0, 'free', null, ctx);
        expect(resumeTimer(s, 5)).toBe(s);
        const p = pauseTimer(s, 5);
        expect(pauseTimer(p, 9)).toBe(p);
    });
    it('never goes negative if the clock moves back', () => {
        expect(elapsedMs(startTimer(10_000, 'free', null, ctx), 5_000)).toBe(0);
    });
    it('counts down and clamps at zero', () => {
        const s = startTimer(0, 'countdown', 25, ctx);
        expect(remainingMs(s, 5 * MIN)).toBe(20 * MIN);
        expect(remainingMs(s, 40 * MIN)).toBe(0);
        expect(displaySeconds(s, 500)).toBe(25 * 60 - 0); // ceil of 24:59.5
        expect(remainingMs(startTimer(0, 'free', null, ctx), 1)).toBeNull();
    });
    it('ring fraction: time left for countdown, position in the hour for free', () => {
        expect(ringFraction(startTimer(0, 'countdown', 50, ctx), 25 * MIN)).toBeCloseTo(0.5);
        expect(ringFraction(startTimer(0, 'free', null, ctx), 90 * MIN)).toBeCloseTo(0.5);
    });
});

describe('sessionMinutes', () => {
    it('rounds, with a floor of 1 and a cap of 720', () => {
        expect(sessionMinutes(10_000)).toBe(1);
        expect(sessionMinutes(89 * 1000)).toBe(1);
        expect(sessionMinutes(90 * 1000)).toBe(2);
        expect(sessionMinutes(25 * MIN + 29_000)).toBe(25);
        expect(sessionMinutes(5000 * MIN)).toBe(720);
    });
});

describe('formatting and input', () => {
    it('formats the clock', () => {
        expect(formatClock(0)).toBe('00:00');
        expect(formatClock(25 * 60)).toBe('25:00');
        expect(formatClock(3600 + 61)).toBe('1:01:01');
    });
    it('formats minutes', () => {
        expect(formatMinutes(0)).toBe('0m');
        expect(formatMinutes(85)).toBe('1h 25m');
        expect(formatMinutes(45)).toBe('45m');
    });
    it('parses minutes input strictly', () => {
        expect(parseMinutesInput(' 25 ')).toBe(25);
        for (const bad of ['', '0', '721', '1.5', '-3', 'abc', '1e2', '0001']) expect(parseMinutesInput(bad)).toBeNull();
        expect(parseMinutesInput('720')).toBe(720);
    });
});

describe('persisted state', () => {
    it('round-trips', () => {
        const s = pauseTimer(startTimer(123, 'countdown', 50, ctx), 456);
        expect(parseTimerState(serializeTimer(s))).toEqual(s);
    });
    it('rejects malformed or tampered values', () => {
        const ok = JSON.parse(serializeTimer(startTimer(123, 'countdown', 50, ctx)));
        expect(parseTimerState(null)).toBeNull();
        expect(parseTimerState('not json')).toBeNull();
        expect(parseTimerState('[]')).toBeNull();
        expect(parseTimerState(JSON.stringify({ ...ok, v: 2 }))).toBeNull();
        expect(parseTimerState(JSON.stringify({ ...ok, startedAt: 'x' }))).toBeNull();
        expect(parseTimerState(JSON.stringify({ ...ok, targetMin: 0 }))).toBeNull();
        expect(parseTimerState(JSON.stringify({ ...ok, pausedTotalMs: -1 }))).toBeNull();
        expect(parseTimerState(JSON.stringify({ ...ok, ctx: { ...ctx, label: 3 } }))).toBeNull();
    });
});

describe('picker helpers', () => {
    const pack = ExamPackSchema.parse({
        schemaVersion: 1, id: 'd', name: 'D', shortName: 'D', body: 'B', family: 'custom',
        officialSite: null, lastVerified: null, origin: 'custom',
        stages: [{ id: 's', name: 'S', papers: [
            { id: 'p1', name: 'P1', marks: null, durationMin: null, questions: null, negativeMarking: null,
              subjects: [{ id: 'sub', name: 'Sub', topics: [{ id: 't1', name: 'T1' }, { id: 't2', name: 'T2' }] }] },
            { id: 'p2', name: 'P2', marks: null, durationMin: null, questions: null, negativeMarking: null,
              subjects: [{ id: 'sub', name: 'Sub again', topics: [{ id: 't1', name: 'T1' }] }] },
        ] }],
    });
    const flat = flattenTopics(pack);
    it('dedupes subjects and topics', () => {
        expect(subjectOptions(flat)).toEqual([{ id: 'sub', name: 'Sub' }]);
        expect(topicOptions(flat, 'sub').map(t => t.id)).toEqual(['t1', 't2']);
        expect(topicOptions(flat, null)).toEqual([]);
    });
    it('resolves the topic query param to its subject', () => {
        expect(resolveTopicParam(flat, 't2')).toEqual({ subjectId: 'sub', topicId: 't2' });
        expect(resolveTopicParam(flat, 'nope')).toBeNull();
        expect(resolveTopicParam(flat, null)).toBeNull();
    });
});
