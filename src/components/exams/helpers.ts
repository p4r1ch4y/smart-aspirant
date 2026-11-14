import type { ExamPack, ExamFamily, Source } from '@/domain/exam/schema';
import { nextExamDate } from '@/domain/exam/selectors';
import type { Target } from '@/db/types';
import type { CatalogEntry } from '@/data/exams/catalog';
import { parseLocalDateKey } from '@/utils/date';

export const NOT_STATED = 'Not stated in the notice';

export type DateInfo =
    | { kind: 'official'; date: string; stageName: string }
    | { kind: 'own'; date: string; stageName: string }
    | { kind: 'none' };

/** Which date label a target card shows: official (from a pack cycle), own (override) or none. */
export function describeDate(
    target: Pick<Target, 'cycleYear' | 'stageFocus' | 'dateOverride'>,
    pack: ExamPack | null,
    todayKey: string,
): DateInfo {
    const next = nextExamDate(target, pack, todayKey);
    if (!next) return { kind: 'none' };
    return { kind: next.source === 'override' ? 'own' : 'official', date: next.date, stageName: next.stageShortName };
}

export const DATE_LABEL: Record<DateInfo['kind'], string> = {
    official: 'Official date',
    own: 'Your date',
    none: 'No date yet',
};

/** "23 May 2027" from YYYY-MM-DD, in the viewer's locale. Falls back to the key. */
export function formatDateKey(key: string): string {
    const d = parseLocalDateKey(key);
    if (!d) return key;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Moves `id` one step up (-1) or down (+1). Returns the same order if it cannot move. */
export function moveId(ids: readonly string[], id: string, dir: -1 | 1): string[] {
    const from = ids.indexOf(id);
    const to = from + dir;
    if (from < 0 || to < 0 || to >= ids.length) return [...ids];
    const out = [...ids];
    [out[from], out[to]] = [out[to], out[from]];
    return out;
}

export type HoursResult = { ok: true; value: number | null } | { ok: false; error: string };

/** Parses the weekly-hours field. Empty means "not set". Range 0..112. */
export function parseHours(raw: string): HoursResult {
    const text = raw.trim();
    if (text === '') return { ok: true, value: null };
    const n = Number(text);
    if (!Number.isFinite(n)) return { ok: false, error: 'Enter a number of hours.' };
    if (n < 0 || n > 112) return { ok: false, error: 'Hours per week must be between 0 and 112.' };
    return { ok: true, value: n };
}

export type DateCheck = { ok: true; value: string | null } | { ok: false; error: string };

/** Optional date field: empty is fine, otherwise a real calendar day that is not in the past. */
export function checkOptionalDate(raw: string, todayKey: string): DateCheck {
    const text = raw.trim();
    if (text === '') return { ok: true, value: null };
    if (!parseLocalDateKey(text)) return { ok: false, error: 'Enter a valid date.' };
    if (text < todayKey) return { ok: false, error: 'Pick a date from today onwards.' };
    return { ok: true, value: text };
}

function hostOf(url: string): string | null {
    try {
        return new URL(url).hostname.toLowerCase().replace(/^www\./, '');
    } catch {
        return null;
    }
}

/** True for gov.in / nic.in hosts and for the exam body's own site (pack.officialSite). */
export function isOfficialSource(url: string, officialSite: string | null): boolean {
    const host = hostOf(url);
    if (!host) return false;
    if (host === 'gov.in' || host.endsWith('.gov.in') || host === 'nic.in' || host.endsWith('.nic.in')) return true;
    const own = officialSite ? hostOf(officialSite) : null;
    return own !== null && (host === own || host.endsWith(`.${own}`));
}

/** Pack sources plus cycle sources, one entry per URL, first title wins. */
export function collectSources(pack: ExamPack): Source[] {
    const seen = new Set<string>();
    const out: Source[] = [];
    for (const s of [...pack.sources, ...pack.cycles.flatMap(c => c.sources)]) {
        if (seen.has(s.url)) continue;
        seen.add(s.url);
        out.push(s);
    }
    return out;
}

export interface UpcomingDate {
    year: number;
    stageId: string;
    stageName: string;
    date: string;
}

/** Cycle dates on or after today, soonest first. */
export function upcomingDates(pack: ExamPack, todayKey: string): UpcomingDate[] {
    const name = (id: string) => pack.stages.find(s => s.id === id)?.name ?? id;
    const out: UpcomingDate[] = [];
    for (const cycle of pack.cycles) {
        for (const [stageId, date] of Object.entries(cycle.stageDates)) {
            if (date >= todayKey) out.push({ year: cycle.year, stageId, stageName: name(stageId), date });
        }
    }
    return out.sort((a, b) => a.date.localeCompare(b.date));
}

export interface FamilyGroup {
    family: ExamFamily;
    entries: CatalogEntry[];
}

/** Groups catalog entries by family, keeping the catalog's own order. */
export function groupByFamily(entries: readonly CatalogEntry[]): FamilyGroup[] {
    const groups: FamilyGroup[] = [];
    for (const entry of entries) {
        let group = groups.find(g => g.family === entry.family);
        if (!group) {
            group = { family: entry.family, entries: [] };
            groups.push(group);
        }
        group.entries.push(entry);
    }
    return groups;
}

/** Cycle years that have at least one stage date. */
export function cycleYears(pack: ExamPack | null | undefined): number[] {
    return (pack?.cycles ?? []).map(c => c.year).sort((a, b) => a - b);
}

/** Message for a caught error, safe to show in a toast. */
export function errorMessage(e: unknown): string {
    return e instanceof Error && e.message ? e.message : 'Something went wrong. Please try again.';
}
