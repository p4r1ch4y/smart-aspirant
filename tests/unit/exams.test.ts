import { describe, expect, it } from 'vitest';
import type { ExamPack } from '@/domain/exam/schema';
import { CATALOG } from '@/data/exams/catalog';
import {
    checkOptionalDate, collectSources, cycleYears, describeDate, groupByFamily, isOfficialSource,
    moveId, parseHours, upcomingDates,
} from '@/components/exams/helpers';

const src = (url: string) => ({ url, title: url, accessed: '2026-01-01' });
const pack: ExamPack = {
    schemaVersion: 1, id: 'x', name: 'X', shortName: 'X', body: 'B', family: 'ssc', officialSite: 'https://www.ibps.in',
    stages: [{ id: 'p', name: 'Prelims', papers: [] }, { id: 'm', name: 'Mains', papers: [] }],
    cycles: [
        { year: 2026, stageDates: { p: '2026-01-10' }, sources: [src('https://a.gov.in/1')] },
        { year: 2027, stageDates: { p: '2027-05-01', m: '2027-08-01' }, sources: [src('https://a.gov.in/1'), src('https://b.com/2')] },
    ],
    sources: [src('https://a.gov.in/1')], lastVerified: null, origin: 'curated',
};
const blank = { cycleYear: null, stageFocus: null, dateOverride: null };

describe('describeDate', () => {
    it('labels override, cycle and none', () => {
        expect(describeDate({ ...blank, dateOverride: '2027-01-01' }, pack, '2026-06-01').kind).toBe('own');
        expect(describeDate(blank, pack, '2026-06-01')).toMatchObject({ kind: 'official', date: '2027-05-01' });
        expect(describeDate(blank, null, '2026-06-01').kind).toBe('none');
    });
});

describe('moveId', () => {
    it('swaps neighbours and ignores edges', () => {
        expect(moveId(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']);
        expect(moveId(['a', 'b', 'c'], 'b', 1)).toEqual(['a', 'c', 'b']);
        expect(moveId(['a', 'b'], 'a', -1)).toEqual(['a', 'b']);
        expect(moveId(['a', 'b'], 'z', 1)).toEqual(['a', 'b']);
    });
});

describe('parseHours', () => {
    it('accepts 0..112 and empty', () => {
        expect(parseHours('')).toEqual({ ok: true, value: null });
        expect(parseHours('0')).toEqual({ ok: true, value: 0 });
        expect(parseHours('112')).toEqual({ ok: true, value: 112 });
        expect(parseHours('112.5').ok).toBe(false);
        expect(parseHours('-1').ok).toBe(false);
        expect(parseHours('abc').ok).toBe(false);
    });
});

describe('checkOptionalDate', () => {
    it('rejects past and invalid dates', () => {
        expect(checkOptionalDate('', '2026-06-01')).toEqual({ ok: true, value: null });
        expect(checkOptionalDate('2026-06-01', '2026-06-01')).toEqual({ ok: true, value: '2026-06-01' });
        expect(checkOptionalDate('2026-05-31', '2026-06-01').ok).toBe(false);
        expect(checkOptionalDate('2026-02-31', '2026-01-01').ok).toBe(false);
    });
});

describe('isOfficialSource', () => {
    it('flags gov.in, nic.in and the pack own site', () => {
        expect(isOfficialSource('https://www.upsc.gov.in/x.pdf', null)).toBe(true);
        expect(isOfficialSource('https://x.nic.in/a', null)).toBe(true);
        expect(isOfficialSource('https://www.ibps.in/a.pdf', 'https://www.ibps.in')).toBe(true);
        expect(isOfficialSource('https://news.example.com/a', 'https://www.ibps.in')).toBe(false);
        expect(isOfficialSource('https://evilgov.in/a', null)).toBe(false);
        expect(isOfficialSource('not a url', null)).toBe(false);
    });
});

describe('pack helpers', () => {
    it('dedupes sources, lists upcoming dates and cycle years', () => {
        expect(collectSources(pack).map(s => s.url)).toEqual(['https://a.gov.in/1', 'https://b.com/2']);
        expect(upcomingDates(pack, '2026-06-01').map(u => u.date)).toEqual(['2027-05-01', '2027-08-01']);
        expect(cycleYears(pack)).toEqual([2026, 2027]);
    });
    it('groups the catalog by family in catalog order', () => {
        const groups = groupByFamily(CATALOG);
        expect(groups.map(g => g.family)).toEqual([...new Set(CATALOG.map(e => e.family))]);
        expect(groups.flatMap(g => g.entries)).toHaveLength(CATALOG.length);
    });
});
