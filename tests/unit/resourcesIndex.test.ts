import { describe, expect, it } from 'vitest';
import {
    officialForFamily, officialLinksForPack, officialPagesForPack, popularForFamily, resolvePinned, resourcesForFamilies,
    searchResources, sortOfficialFirst, togglePinned, getResources, type Resource,
} from '@/data/resources';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

function res(id: string, over: Partial<Resource> = {}): Resource {
    return {
        id, title: id, url: `https://example.com/${id}`, description: 'desc', category: 'books', kind: 'website',
        families: ['all'], publisher: 'Pub', official: false, languages: ['en'],
        verified: { on: '2026-11-15', method: 'http-200' },
        ...over,
    };
}

const list = [
    res('a', { title: 'Alpha Polity', publisher: 'Laxmikanth' }),
    res('b', { official: true, families: ['ssc'], title: 'SSC Site', category: 'official' }),
    res('c', { families: ['upsc'], description: 'Economy notes' }),
    res('d', { official: true, families: ['all'] }),
    res('e', { category: 'ai-tools' }),
];

describe('resources helpers', () => {
    it('sorts official first, stable', () => {
        expect(sortOfficialFirst(list).map(r => r.id)).toEqual(['b', 'd', 'a', 'c', 'e']);
    });
    it('filters by family and always keeps general ones', () => {
        expect(resourcesForFamilies(['ssc'], list).map(r => r.id)).toEqual(['a', 'b', 'd', 'e']);
        expect(resourcesForFamilies([], list).map(r => r.id)).toEqual(['a', 'd', 'e']);
    });
    it('searches title, publisher and description, all words', () => {
        expect(searchResources(list, 'laxmi').map(r => r.id)).toEqual(['a']);
        expect(searchResources(list, 'economy notes').map(r => r.id)).toEqual(['c']);
        expect(searchResources(list, 'alpha economy')).toEqual([]);
        expect(searchResources(list, '  ')).toHaveLength(5);
    });
    it('builds official links without duplicate hosts', () => {
        const links = officialLinksForPack({
            shortName: 'SSC CGL',
            officialSite: 'https://ssc.gov.in/',
            sources: [
                { url: 'https://ssc.gov.in/notice.pdf', title: 'n', accessed: '2026-01-01' },
                { url: 'https://www.pib.gov.in/x?y=1', title: 'n', accessed: '2026-01-01' },
                { url: 'https://pib.gov.in/z', title: 'n', accessed: '2026-01-01' },
            ],
        });
        expect(links).toEqual([
            { title: 'SSC CGL official site', url: 'https://ssc.gov.in/' },
            { title: 'pib.gov.in', url: 'https://www.pib.gov.in/' },
        ]);
        expect(officialLinksForPack(null)).toEqual([]);
    });
    it('official-for-family excludes general entries', () => {
        expect(officialForFamily(list, 'ssc').map(r => r.id)).toEqual(['b']);
        expect(officialForFamily(list, null)).toEqual([]);
    });
    it('popular puts family first, skips ai-tools and excluded, caps', () => {
        expect(popularForFamily(list, 'ssc', 8).map(r => r.id)).toEqual(['b', 'd', 'a']);
        expect(popularForFamily(list, 'ssc', 8, new Set(['b'])).map(r => r.id)).toEqual(['d', 'a']);
        expect(popularForFamily(list, 'ssc', 1).map(r => r.id)).toEqual(['b']);
    });
    it('toggles pins and enforces the cap', () => {
        expect(togglePinned(['x'], 'y')).toEqual(['x', 'y']);
        expect(togglePinned(['x', 'y'], 'x')).toEqual(['y']);
        expect(togglePinned(['x', 'y'], 'z', 2)).toEqual(['x', 'y']);
        expect(togglePinned(['x', 'y'], 'x', 2)).toEqual(['y']);
    });
    it('resolves pinned ids in order and drops unknown ones', () => {
        expect(resolvePinned(list, ['c', 'gone', 'a']).map(r => r.id)).toEqual(['c', 'a']);
    });
});

describe('officialPagesForPack', () => {
    const pages = [
        res('body', { official: true, category: 'official', publisher: 'Exam Board', url: 'https://other.gov.in/' }),
        res('host', { official: true, category: 'official', url: 'https://www.board.gov.in/calendar/' }),
        res('sub', { official: true, category: 'official', url: 'https://apply.board.gov.in/' }),
        res('lookalike', { official: true, category: 'official', url: 'https://notboard.gov.in/' }),
        res('unofficial', { category: 'official', publisher: 'Exam Board' }),
        res('report', { official: true, category: 'government-reports', publisher: 'Exam Board' }),
    ];

    it('matches by publisher or official host, official listing pages only', () => {
        const got = officialPagesForPack({ body: 'Exam Board', officialSite: 'https://board.gov.in' }, pages);
        expect(got.map(r => r.id)).toEqual(['body', 'host', 'sub']);
        expect(officialPagesForPack(null, pages)).toEqual([]);
        expect(officialPagesForPack({ body: 'Nobody', officialSite: null }, pages)).toEqual([]);
    });

    it('gives every built-in exam pack at least one official page to fall back on', () => {
        const dir = join(process.cwd(), 'src/data/exams/packs');
        for (const f of readdirSync(dir).filter(n => n.endsWith('.json'))) {
            const pack = JSON.parse(readFileSync(join(dir, f), 'utf8'));
            expect(officialPagesForPack(pack, getResources()).length, f).toBeGreaterThan(0);
        }
    });
});
