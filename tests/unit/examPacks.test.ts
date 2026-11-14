import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ExamPackSchema, TaxonomySchema } from '@/domain/exam/schema';

const root = join(process.cwd(), 'src/data/exams');
const taxonomy = TaxonomySchema.parse(JSON.parse(readFileSync(join(root, 'taxonomy.json'), 'utf8')));
const taxonomyIds = new Set(taxonomy.areas.flatMap(a => a.topics.map(t => t.id)));
const packFiles = readdirSync(join(root, 'packs')).filter(f => f.endsWith('.json'));

describe('taxonomy', () => {
    it('has unique ids', () => {
        const all = taxonomy.areas.flatMap(a => a.topics.map(t => t.id));
        expect(new Set(all).size).toBe(all.length);
    });
});

describe.each(packFiles)('exam pack %s', file => {
    const raw = JSON.parse(readFileSync(join(root, 'packs', file), 'utf8'));

    it('matches the schema', () => {
        const result = ExamPackSchema.safeParse(raw);
        expect(result.success ? [] : result.error.issues.map(i => `${i.path.join('.')}: ${i.message}`)).toEqual([]);
    });

    const pack = ExamPackSchema.safeParse(raw).data;
    if (!pack) return;

    it('file name equals pack id', () => {
        expect(file).toBe(`${pack.id}.json`);
    });

    it('curated packs cite official sources and a verification date', () => {
        if (pack.origin !== 'curated') return;
        expect(pack.sources.length).toBeGreaterThan(0);
        expect(pack.lastVerified).not.toBeNull();
        expect(pack.stages.length).toBeGreaterThan(0);
    });

    it('uses unique ids at each level', () => {
        const dupes = (ids: string[]) => ids.filter((id, i) => ids.indexOf(id) !== i);
        expect(dupes(pack.stages.map(s => s.id))).toEqual([]);
        for (const s of pack.stages) {
            expect(dupes(s.papers.map(p => p.id))).toEqual([]);
            for (const p of s.papers) {
                expect(dupes(p.subjects.map(x => x.id))).toEqual([]);
                for (const sub of p.subjects) expect(dupes(sub.topics.map(t => t.id))).toEqual([]);
            }
        }
    });

    it('only uses taxonomy tags that exist', () => {
        const unknown = pack.stages.flatMap(s => s.papers.flatMap(p => p.subjects.flatMap(sub => sub.topics.flatMap(t => t.tags))))
            .filter(tag => !taxonomyIds.has(tag));
        expect([...new Set(unknown)]).toEqual([]);
    });

    it('cycle dates point at real stages', () => {
        const stageIds = new Set(pack.stages.map(s => s.id));
        const bad = pack.cycles.flatMap(c => Object.keys(c.stageDates).filter(k => !stageIds.has(k)));
        expect(bad).toEqual([]);
    });
});
