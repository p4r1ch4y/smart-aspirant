import type { ExamFamily, ExamPack } from '@/domain/exam/schema';
import catalogJson from './catalog.json';
import { ResourceCatalogSchema, type Resource, type ResourceCategory } from './schema';

export type { Resource, ResourceCategory } from './schema';
export { CATEGORY_LABELS } from './schema';

export type ResourceFamily = ExamFamily | 'all';

export interface OfficialLink {
    title: string;
    url: string;
}

/** Most resources a user can pin. */
export const MAX_PINNED = 12;

/** Official resources first, then by title. Stable and does not mutate the input. */
export function sortOfficialFirst(list: readonly Resource[]): Resource[] {
    return list
        .map((r, i) => ({ r, i }))
        .sort((a, b) => {
            if (a.r.official !== b.r.official) return a.r.official ? -1 : 1;
            return a.i - b.i;
        })
        .map(x => x.r);
}

// Parsed once at module load; a bad catalog fails loudly here and in tests.
const ALL: readonly Resource[] = sortOfficialFirst(ResourceCatalogSchema.parse(catalogJson).resources);

export function getResources(): readonly Resource[] {
    return ALL;
}

/** Resources that help any of the given families, plus the general ('all') ones. */
export function resourcesForFamilies(
    families: readonly ExamFamily[],
    list: readonly Resource[] = ALL,
): Resource[] {
    const wanted = new Set<ResourceFamily>(families);
    wanted.add('all');
    return list.filter(r => r.families.some(f => wanted.has(f)));
}

/** Every whitespace separated word of the query must appear in title, publisher or description. */
export function searchResources(list: readonly Resource[], query: string): Resource[] {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return [...list];
    return list.filter(r => {
        const hay = `${r.title} ${r.publisher} ${r.description}`.toLowerCase();
        return words.every(w => hay.includes(w));
    });
}

function hostOf(url: string): string | null {
    try {
        return new URL(url).hostname.replace(/^www\./, '');
    } catch {
        return null;
    }
}

/** The exam's official site plus each distinct host its sources were read from. */
export function officialLinksForPack(
    pack: Pick<ExamPack, 'shortName' | 'officialSite' | 'sources'> | null | undefined,
    /** Resources already shown; pack links to the same site are skipped to avoid duplicates. */
    alreadyShown: readonly Pick<Resource, 'url'>[] = [],
): OfficialLink[] {
    if (!pack) return [];
    const out: OfficialLink[] = [];
    const seen = new Set<string>(alreadyShown.map(r => hostOf(r.url)).filter((h): h is string => h !== null));
    if (pack.officialSite) {
        const host = hostOf(pack.officialSite);
        if (host && !seen.has(host)) {
            seen.add(host);
            out.push({ title: `${pack.shortName} official site`, url: pack.officialSite });
        }
    }
    for (const s of pack.sources ?? []) {
        if (!s.url.startsWith('https://')) continue;
        const host = hostOf(s.url);
        if (!host || seen.has(host)) continue;
        seen.add(host);
        out.push({ title: host, url: `https://${new URL(s.url).host}/` });
    }
    return out;
}

/**
 * The conducting body's own pages (calendar, notices, previous papers) from the catalog. Exam
 * bodies move PDFs when they rebuild their sites (UPSC did in Nov 2026), and these listing pages
 * are the place to find a moved notice. Matched by publisher name or by the pack's official host.
 */
export function officialPagesForPack(
    pack: Pick<ExamPack, 'body' | 'officialSite'> | null | undefined,
    list: readonly Resource[] = ALL,
): Resource[] {
    if (!pack) return [];
    const site = pack.officialSite ? hostOf(pack.officialSite) : null;
    return list.filter(r => {
        if (!r.official || r.category !== 'official') return false;
        if (r.publisher === pack.body) return true;
        const host = hostOf(r.url);
        return site !== null && host !== null && (host === site || host.endsWith(`.${site}`));
    });
}

/** Official resources written for this family only (not the general ones). */
export function officialForFamily(list: readonly Resource[], family: ExamFamily | null): Resource[] {
    if (!family) return [];
    return list.filter(r => r.official && r.families.includes(family));
}

/** Family specific first, then general; official first inside each; skips excluded ids and ai-tools. */
export function popularForFamily(
    list: readonly Resource[],
    family: ExamFamily | null,
    max: number,
    excludeIds: ReadonlySet<string> = new Set(),
): Resource[] {
    const usable = list.filter(r => r.category !== 'ai-tools' && !excludeIds.has(r.id));
    const specific = family ? usable.filter(r => r.families.includes(family)) : [];
    const general = usable.filter(r => r.families.includes('all') && !specific.includes(r));
    return [...sortOfficialFirst(specific), ...sortOfficialFirst(general)].slice(0, max);
}

export function byCategory(list: readonly Resource[], category: ResourceCategory): Resource[] {
    return list.filter(r => r.category === category);
}

/** Adds or removes an id. Adding past the cap is refused (returns the same array). */
export function togglePinned(
    pinned: readonly string[],
    id: string,
    max: number = MAX_PINNED,
): string[] {
    if (pinned.includes(id)) return pinned.filter(p => p !== id);
    if (pinned.length >= max) return [...pinned];
    return [...pinned, id];
}

/** Pinned ids resolved to resources, in pin order; ids no longer in the catalog are dropped. */
export function resolvePinned(list: readonly Resource[], pinned: readonly string[]): Resource[] {
    const byId = new Map(list.map(r => [r.id, r]));
    return pinned.flatMap(id => {
        const r = byId.get(id);
        return r ? [r] : [];
    });
}
