import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ResourceCatalogSchema } from '@/data/resources/schema';

const raw = JSON.parse(readFileSync(join(process.cwd(), 'src/data/resources/catalog.json'), 'utf8'));

describe('resource catalog', () => {
    const parsed = ResourceCatalogSchema.safeParse(raw);

    it('matches the schema', () => {
        expect(parsed.success ? [] : parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`)).toEqual([]);
    });

    const resources = parsed.data?.resources ?? [];

    it('has unique ids and urls', () => {
        const dupes = (xs: string[]) => xs.filter((x, i) => xs.indexOf(x) !== i);
        expect(dupes(resources.map(r => r.id))).toEqual([]);
        expect(dupes(resources.map(r => r.url.replace(/\/$/, '')))).toEqual([]);
    });

    it('telegram entries point at t.me and youtube entries at youtube.com', () => {
        for (const r of resources) {
            if (r.kind === 'telegram') expect(r.url).toMatch(/^https:\/\/t\.me\//);
            if (r.kind === 'youtube') expect(r.url).toMatch(/^https:\/\/(www\.)?youtube\.com\//);
        }
    });

    it('marks only government or exam-body domains as official', () => {
        const officialHost = /(\.gov\.in|\.nic\.in|upsc\.gov\.in|ssc\.gov\.in|ibps\.in|rbi\.org\.in|sbi\.bank\.in|sbi\.co\.in|licindia\.in|indianrailways\.gov\.in|ncert\.nic\.in|swayam\.gov\.in|ndl\.iitkgp\.ac\.in)$/;
        const bad = resources.filter(r => r.official && !officialHost.test(new URL(r.url).hostname)).map(r => r.id);
        expect(bad).toEqual([]);
    });
});
