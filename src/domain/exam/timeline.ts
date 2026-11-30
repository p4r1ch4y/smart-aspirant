import type { Target, TopicProgress } from '@/db/types';
import { daysBetweenKeys, parseLocalDateKey } from '@/utils/date';
import type { Cycle, ExamPack } from './schema';
import { stageShortName, syllabusProgress } from './selectors';

// Exam timeline: one entry per stage, in date order. Only dates that exist in the data are used:
// the user's own date (Target.dateOverride) and the pack's official cycle dates. Nothing is estimated.

export type TimelineTarget = Pick<Target, 'cycleYear' | 'stageFocus' | 'dateOverride'>;
export type TimelineDateKind = 'official' | 'own';
export type TimelineState = 'upcoming' | 'today' | 'passed' | 'undated';

export const DATES_CAVEAT = 'Dates can change. Check the official notice.';
export const NO_DATE_TEXT = 'Date not announced yet';

export interface TimelineStage {
    stageId: string;
    name: string;
    shortName: string;
    /** YYYY-MM-DD, or null when the data states no date for this stage. */
    date: string | null;
    dateKind: TimelineDateKind | null;
    /** Cycle year of an official date; null for the user's own date. */
    cycleYear: number | null;
    /** The pack's official date for this stage when the user's own date replaces it and differs. */
    officialDate: string | null;
    /** Whole days from today (negative once passed). Null when undated. */
    daysLeft: number | null;
    state: TimelineState;
    total: number;
    done: number;
    inProgress: number;
    percent: number;
    remaining: number;
    /** Whole topics a week to finish before the date; null when it does not apply. */
    topicsPerWeek: number | null;
    /** True for the first stage that is today or still ahead. */
    isNext: boolean;
}

export interface TimelineMark {
    stageId: string;
    label: string;
    date: string;
    daysLeft: number;
    /** 0 to 100, position between today and the last known date. */
    offsetPct: number;
    /** Label row (0 is closest to the bar) so neighbouring labels do not overlap. */
    row: number;
}

export interface TimelineBar {
    startKey: string;
    endKey: string;
    totalDays: number;
    marks: TimelineMark[];
    rows: number;
}

export interface TimelineModel {
    stages: TimelineStage[];
    /** Null when no stage date is today or later. */
    bar: TimelineBar | null;
    cycleYear: number | null;
    notes: string | null;
    source: { title: string; url: string } | null;
    /** True when at least one shown date comes from (or sits next to) the pack's official cycle. */
    hasOfficialDates: boolean;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

/** "Sun, 23 May 2027" from YYYY-MM-DD. Falls back to the key. */
export function formatLongDate(key: string): string {
    const d = parseLocalDateKey(key);
    return d ? `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : key;
}

/** "23 May 2027" from YYYY-MM-DD. Falls back to the key. */
export function formatShortDate(key: string): string {
    const d = parseLocalDateKey(key);
    return d ? `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : key;
}

/** "in 174 days", "in 1 day", "Today" or "Passed". */
export function daysBadge(daysLeft: number): string {
    if (daysLeft < 0) return 'Passed';
    if (daysLeft === 0) return 'Today';
    return `in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`;
}

/** Whole topics per week to finish `remaining` topics before the date, or null when it does not apply. */
export function topicsPerWeek(remaining: number, daysLeft: number | null): number | null {
    if (daysLeft === null || daysLeft <= 0 || remaining <= 0) return null;
    const weeks = Math.max(1, Math.floor(daysLeft / 7));
    return Math.ceil(remaining / weeks);
}

/**
 * The cycle whose dates are shown: the target's chosen year when the pack has it, else the cycle with the
 * soonest date that is not in the past, else the newest cycle.
 */
export function pickCycle(pack: ExamPack, target: Pick<TimelineTarget, 'cycleYear'>, todayKey: string): Cycle | null {
    if (target.cycleYear != null) {
        const chosen = pack.cycles.find(c => c.year === target.cycleYear);
        if (chosen) return chosen;
    }
    let best: { cycle: Cycle; date: string } | null = null;
    for (const cycle of pack.cycles) {
        for (const date of Object.values(cycle.stageDates)) {
            if (date >= todayKey && (!best || date < best.date)) best = { cycle, date };
        }
    }
    if (best) return best.cycle;
    return [...pack.cycles].sort((a, b) => b.year - a.year)[0] ?? null;
}

/**
 * Greedy label rows: each mark takes the lowest row whose previous label is at least `minGapPct` away.
 * When every row is crowded it takes the row whose last label is furthest away.
 */
export function assignLabelRows(offsets: readonly number[], minGapPct = 26, maxRows = 3): number[] {
    const lastOffset: number[] = [];
    return offsets.map(offset => {
        let row = lastOffset.findIndex(last => Math.abs(offset - last) >= minGapPct);
        if (row === -1) {
            if (lastOffset.length < maxRows) row = lastOffset.length;
            else {
                row = 0;
                for (let r = 1; r < lastOffset.length; r++) {
                    if (Math.abs(offset - lastOffset[r]) > Math.abs(offset - lastOffset[row])) row = r;
                }
            }
        }
        lastOffset[row] = offset;
        return row;
    });
}

export function buildTimeline(
    pack: ExamPack,
    target: TimelineTarget,
    progress: ReadonlyMap<string, TopicProgress>,
    todayKey: string,
): TimelineModel {
    const cycle = pickCycle(pack, target, todayKey);
    const ownDate = target.dateOverride && parseLocalDateKey(target.dateOverride) ? target.dateOverride : null;
    // The user's own date belongs to the stage they track, else the first stage (same rule as nextExamDate).
    const ownStageId = (pack.stages.find(s => s.id === target.stageFocus) ?? pack.stages[0])?.id ?? null;

    const stages = pack.stages.map((stage, index): TimelineStage & { index: number } => {
        const official = cycle?.stageDates[stage.id] ?? null;
        const isOwn = ownDate !== null && stage.id === ownStageId;
        const date = isOwn ? ownDate : official;
        const dateKind: TimelineDateKind | null = isOwn ? 'own' : official ? 'official' : null;
        const daysLeft = date ? daysBetweenKeys(todayKey, date) : null;
        const state: TimelineState =
            daysLeft === null ? 'undated' : daysLeft > 0 ? 'upcoming' : daysLeft === 0 ? 'today' : 'passed';
        const counts = syllabusProgress({ ...pack, stages: [stage] }, progress);
        const remaining = counts.total - counts.done;
        return {
            index,
            stageId: stage.id,
            name: stage.name,
            shortName: stageShortName(stage),
            date,
            dateKind,
            cycleYear: dateKind === 'official' && cycle ? cycle.year : null,
            officialDate: isOwn && official && official !== ownDate ? official : null,
            daysLeft,
            state,
            total: counts.total,
            done: counts.done,
            inProgress: counts.inProgress,
            percent: counts.percent,
            remaining,
            topicsPerWeek: topicsPerWeek(remaining, daysLeft),
            isNext: false,
        };
    });

    stages.sort((a, b) => {
        if (a.date && b.date) return a.date.localeCompare(b.date) || a.index - b.index;
        if (a.date) return -1;
        if (b.date) return 1;
        return a.index - b.index;
    });
    const next = stages.find(s => s.state === 'upcoming' || s.state === 'today');
    if (next) next.isNext = true;

    const ahead = stages.filter(s => s.date && s.daysLeft !== null && s.daysLeft >= 0);
    let bar: TimelineBar | null = null;
    if (ahead.length > 0) {
        const last = ahead[ahead.length - 1];
        const totalDays = Math.max(last.daysLeft ?? 0, 1);
        const offsets = ahead.map(s => Math.round(((s.daysLeft ?? 0) / totalDays) * 1000) / 10);
        const rows = assignLabelRows(offsets);
        bar = {
            startKey: todayKey,
            endKey: last.date ?? todayKey,
            totalDays,
            rows: Math.max(...rows) + 1,
            marks: ahead.map((s, i) => ({
                stageId: s.stageId,
                label: s.shortName,
                date: s.date ?? todayKey,
                daysLeft: s.daysLeft ?? 0,
                offsetPct: offsets[i],
                row: rows[i],
            })),
        };
    }

    const cycleHasDates = cycle !== null && Object.keys(cycle.stageDates).length > 0;
    const first = cycle?.sources[0];
    return {
        stages: stages.map(s => {
            const { index: _index, ...rest } = s;
            void _index;
            return rest;
        }),
        bar,
        cycleYear: cycle?.year ?? null,
        notes: cycleHasDates ? (cycle?.notes ?? null) : null,
        source: cycleHasDates && first ? { title: first.title, url: first.url } : null,
        hasOfficialDates: stages.some(s => s.dateKind === 'official' || s.officialDate !== null),
    };
}

export function dateKindLabel(stage: Pick<TimelineStage, 'dateKind' | 'cycleYear'>): string | null {
    if (stage.dateKind === 'own') return 'Your date';
    if (stage.dateKind === 'official') return stage.cycleYear ? `Official date (${stage.cycleYear} cycle)` : 'Official date';
    return null;
}

/** Compact line for a map node: "23 May 2027, in 174 days". Null when the stage has no date. */
export function stageDateLine(stage: Pick<TimelineStage, 'date' | 'daysLeft'>): string | null {
    if (!stage.date || stage.daysLeft === null) return null;
    return `${formatShortDate(stage.date)}, ${daysBadge(stage.daysLeft).toLowerCase()}`;
}

/** Full sentence for panels and lists: "Your date: Sun, 23 May 2027, in 174 days". */
export function stageDateText(stage: Pick<TimelineStage, 'date' | 'daysLeft' | 'dateKind' | 'cycleYear'>): string {
    if (!stage.date || stage.daysLeft === null) return NO_DATE_TEXT;
    return `${dateKindLabel(stage)}: ${formatLongDate(stage.date)}, ${daysBadge(stage.daysLeft).toLowerCase()}`;
}

/** Words for the time bar, which is a picture to a screen reader. The list below it is the full equivalent. */
export function describeTimeline(model: Pick<TimelineModel, 'bar'>): string {
    const bar = model.bar;
    if (!bar) return 'No upcoming stage dates to show.';
    const parts = bar.marks.map(m => `${m.label}, ${formatLongDate(m.date)}, ${daysBadge(m.daysLeft).toLowerCase()}`);
    return `Time from today, ${formatLongDate(bar.startKey)}, to ${formatLongDate(bar.endKey)}. ${parts.join('. ')}.`;
}
