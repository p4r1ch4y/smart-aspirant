import { z } from '@/utils/zod';

// Exam packs: one JSON file per exam, validated against this schema.
// Rule: every pattern fact comes from an official source listed in `sources`.
// Never fill a value from memory; use null when the source does not state it.

const slug = z.string().regex(/^[a-z0-9]+(?:[-.][a-z0-9]+)*$/, 'lowercase id using a-z, 0-9, "-" and "."');
const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');

export const SourceSchema = z.object({
    url: z.url(),
    title: z.string().min(1),
    /** Short exact quote from the source that supports the facts it is cited for. */
    quote: z.string().max(600).optional(),
    /** Date the source was read. */
    accessed: dateKey,
});

export const TopicSchema = z.object({
    id: slug,
    name: z.string().min(1),
    /** Shared taxonomy ids (src/data/exams/taxonomy.json) so progress can count across exams. */
    tags: z.array(z.string()).default([]),
    subtopics: z.array(z.string().min(1)).default([]),
});

export const SubjectSchema = z.object({
    id: slug,
    name: z.string().min(1),
    topics: z.array(TopicSchema).default([]),
});

export const PaperSchema = z.object({
    id: slug,
    name: z.string().min(1),
    marks: z.number().nonnegative().nullable(),
    durationMin: z.number().positive().nullable(),
    questions: z.number().int().positive().nullable(),
    /** As the notification states it, e.g. "1/3 of the marks assigned to the question". Null if none or not stated. */
    negativeMarking: z.string().nullable(),
    /** Qualifying only (marks not counted in the merit list). */
    qualifying: z.boolean().default(false),
    mode: z.enum(['objective', 'descriptive', 'mixed', 'interview', 'physical', 'skill', 'other']).default('objective'),
    subjects: z.array(SubjectSchema).default([]),
});

export const StageSchema = z.object({
    id: slug,
    name: z.string().min(1),
    /** Short tab label, e.g. "Prelims", "Tier 1". Optional; derived from name when missing. */
    shortName: z.string().min(1).max(16).optional(),
    papers: z.array(PaperSchema).default([]),
});

export const CycleSchema = z.object({
    /** Exam year as the body names it, e.g. 2027 for "CSE 2027". */
    year: z.number().int().min(2000).max(2100),
    /** stage id -> first exam day (YYYY-MM-DD). Only dates the official calendar or notice states. */
    stageDates: z.record(z.string(), dateKey).default({}),
    notes: z.string().max(400).optional(),
    sources: z.array(SourceSchema).min(1),
});

export const ExamFamilySchema = z.enum([
    'upsc', 'ssc', 'banking', 'insurance', 'railways', 'state-psc', 'defence', 'teaching', 'custom',
]);

export const ExamPackSchema = z.object({
    schemaVersion: z.literal(1),
    id: slug,
    name: z.string().min(1),
    shortName: z.string().min(1).max(24),
    /** Conducting body, e.g. "Union Public Service Commission". */
    body: z.string().min(1),
    family: ExamFamilySchema,
    officialSite: z.url().nullable(),
    stages: z.array(StageSchema).default([]),
    cycles: z.array(CycleSchema).default([]),
    sources: z.array(SourceSchema).default([]),
    lastVerified: dateKey.nullable(),
    /** curated: built in and checked; researched: AI-researched by the user; custom: user-made. */
    origin: z.enum(['curated', 'researched', 'custom']),
});

export type Source = z.infer<typeof SourceSchema>;
export type Topic = z.infer<typeof TopicSchema>;
export type Subject = z.infer<typeof SubjectSchema>;
export type Paper = z.infer<typeof PaperSchema>;
export type Stage = z.infer<typeof StageSchema>;
export type Cycle = z.infer<typeof CycleSchema>;
export type ExamFamily = z.infer<typeof ExamFamilySchema>;
export type ExamPack = z.infer<typeof ExamPackSchema>;

export const TaxonomyEntrySchema = z.object({
    id: z.string().regex(/^[a-z]+(?:\.[a-z0-9-]+)+$/),
    name: z.string().min(1),
});
export const TaxonomySchema = z.object({
    areas: z.array(z.object({ id: z.string(), name: z.string(), topics: z.array(TaxonomyEntrySchema) })),
});
export type Taxonomy = z.infer<typeof TaxonomySchema>;
