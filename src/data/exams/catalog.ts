import { ExamPack, ExamPackSchema, ExamFamily } from '@/domain/exam/schema';

export interface CatalogEntry {
    id: string;
    shortName: string;
    name: string;
    family: ExamFamily;
    body: string;
    /** Listed so users see it is coming, but no pack file is curated yet (shown as "Coming soon"). */
    planned?: true;
}

/**
 * Built-in, curated exam packs. Each id has a file at ./packs/<id>.json, except entries
 * marked `planned`. tests/unit/examPacks.test.ts keeps this list and the files in step.
 */
export const CATALOG: readonly CatalogEntry[] = [
    { id: 'upsc-cse', shortName: 'UPSC CSE', name: 'Civil Services Examination', family: 'upsc', body: 'Union Public Service Commission' },
    { id: 'upsc-cds', shortName: 'UPSC CDS', name: 'Combined Defence Services Examination', family: 'upsc', body: 'Union Public Service Commission' },
    { id: 'upsc-capf-ac', shortName: 'UPSC CAPF', name: 'Central Armed Police Forces (Assistant Commandants) Examination', family: 'upsc', body: 'Union Public Service Commission' },
    { id: 'upsc-epfo', shortName: 'UPSC EPFO', name: 'EPFO Enforcement Officer / Accounts Officer and APFC', family: 'upsc', body: 'Union Public Service Commission' },
    { id: 'ssc-cgl', shortName: 'SSC CGL', name: 'Combined Graduate Level Examination', family: 'ssc', body: 'Staff Selection Commission' },
    { id: 'ssc-chsl', shortName: 'SSC CHSL', name: 'Combined Higher Secondary (10+2) Level Examination', family: 'ssc', body: 'Staff Selection Commission' },
    { id: 'ssc-mts', shortName: 'SSC MTS', name: 'Multi-Tasking (Non-Technical) Staff and Havaldar Examination', family: 'ssc', body: 'Staff Selection Commission' },
    { id: 'ssc-gd', shortName: 'SSC GD', name: 'Constable (GD) in CAPFs, SSF, Assam Rifles and NCB', family: 'ssc', body: 'Staff Selection Commission' },
    { id: 'ibps-po', shortName: 'IBPS PO', name: 'Probationary Officers / Management Trainees (CRP PO/MT)', family: 'banking', body: 'Institute of Banking Personnel Selection' },
    { id: 'ibps-clerk', shortName: 'IBPS Clerk', name: 'Customer Service Associates (CRP CSA / Clerks)', family: 'banking', body: 'Institute of Banking Personnel Selection' },
    { id: 'sbi-po', shortName: 'SBI PO', name: 'Probationary Officers', family: 'banking', body: 'State Bank of India' },
    { id: 'sbi-clerk', shortName: 'SBI Clerk', name: 'Junior Associates (Customer Support and Sales)', family: 'banking', body: 'State Bank of India' },
    { id: 'rbi-grade-b', shortName: 'RBI Grade B', name: 'Officers in Grade B (DR) General', family: 'banking', body: 'Reserve Bank of India', planned: true },
    { id: 'lic-aao', shortName: 'LIC AAO', name: 'Assistant Administrative Officer (Generalist)', family: 'insurance', body: 'Life Insurance Corporation of India' },
    { id: 'rrb-ntpc', shortName: 'RRB NTPC', name: 'Non-Technical Popular Categories', family: 'railways', body: 'Railway Recruitment Boards', planned: true },
    { id: 'rrb-group-d', shortName: 'RRB Group D', name: 'Level 1 posts (Group D)', family: 'railways', body: 'Railway Recruitment Boards' },
];

export const FAMILY_LABELS: Record<ExamFamily, string> = {
    upsc: 'UPSC',
    ssc: 'SSC',
    banking: 'Banking',
    insurance: 'Insurance',
    railways: 'Railways',
    'state-psc': 'State PSC',
    defence: 'Defence',
    teaching: 'Teaching',
    custom: 'My exams',
};

// One load and one schema check per pack per page load; the promise is cached so concurrent
// callers share it. A failed load is forgotten so a later call can retry.
const packCache = new Map<string, Promise<ExamPack | null>>();

async function importPack(id: string): Promise<ExamPack | null> {
    const entry = CATALOG.find(e => e.id === id);
    if (!entry || entry.planned) return null;
    const mod = await import(`./packs/${id}.json`);
    const parsed = ExamPackSchema.safeParse(mod.default ?? mod);
    if (!parsed.success) {
        const issue = parsed.error.issues[0];
        // A broken curated pack must be visible to developers, not just show "Coming soon".
        console.error(`Exam pack "${id}" failed validation at ${issue?.path.join('.') || 'root'}: ${issue?.message ?? 'invalid'}`);
        throw parsed.error;
    }
    return parsed.data;
}

/** Loads and validates a built-in pack. Returns null for unknown or planned ids. */
export function loadBuiltInPack(id: string): Promise<ExamPack | null> {
    let pending = packCache.get(id);
    if (!pending) {
        pending = importPack(id);
        packCache.set(id, pending);
        pending.catch(() => packCache.delete(id));
    }
    return pending;
}

/** True when the id belongs to the built-in catalog (curated or planned). */
export function isCatalogId(id: string): boolean {
    return CATALOG.some(e => e.id === id);
}
