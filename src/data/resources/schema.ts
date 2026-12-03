import { z } from '@/utils/zod';
import { ExamFamilySchema } from '@/domain/exam/schema';

// Curated FREE study resources. The app only links out (complement, don't compete):
// it never hosts or mirrors content. Every entry is checked before it ships and records
// when and how its link was verified.

const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');

export const ResourceCategorySchema = z.enum([
    'official', // exam bodies, notifications, previous papers, answer keys
    'books', // NCERT and other free textbooks, libraries
    'current-affairs', // PIB, newspapers' free sections, monthly compilations that are free
    'government-reports', // Economic Survey, Budget, Yojana, India Year Book, PRS
    'video', // YouTube channels and free lecture series
    'telegram', // public Telegram channels run by the educator or institute themselves
    'practice', // free quizzes, mock tests, previous year papers, answer writing
    'maps-data', // maps, atlases, official statistics
    'ai-tools', // free AI tools useful for studying (hand-off targets)
    'apps', // free apps (spaced repetition, focus)
]);

export const ResourceSchema = z.object({
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    title: z.string().min(1).max(80),
    url: z.url().refine(u => u.startsWith('https://'), 'https only'),
    description: z.string().min(1).max(180),
    category: ResourceCategorySchema,
    kind: z.enum(['website', 'youtube', 'telegram', 'pdf', 'app']),
    /** Exam families it helps; 'all' for general resources. */
    families: z.array(z.union([ExamFamilySchema, z.literal('all')])).min(1),
    /** Who runs it, e.g. "Press Information Bureau", "Mrunal Patel". */
    publisher: z.string().min(1).max(80),
    /** Published by a government body or the exam conductor itself. */
    official: z.boolean(),
    languages: z.array(z.enum(['en', 'hi'])).min(1),
    /** Short note on any limit, e.g. "Free with sign-up", "Some paid courses on the same site". */
    freeNote: z.string().max(120).optional(),
    verified: z.object({
        on: dateKey,
        /** How the link was confirmed to work and to be the real thing. */
        method: z.enum(['http-200', 'browser', 'telegram-preview', 'youtube-page']),
        note: z.string().max(200).optional(),
    }),
});

export const ResourceCatalogSchema = z.object({
    schemaVersion: z.literal(1),
    resources: z.array(ResourceSchema),
});

export type ResourceCategory = z.infer<typeof ResourceCategorySchema>;
export type Resource = z.infer<typeof ResourceSchema>;
export type ResourceCatalog = z.infer<typeof ResourceCatalogSchema>;

export const CATEGORY_LABELS: Record<ResourceCategory, string> = {
    official: 'Official',
    books: 'Books and libraries',
    'current-affairs': 'Current affairs',
    'government-reports': 'Government reports',
    video: 'Video lectures',
    telegram: 'Telegram channels',
    practice: 'Practice and PYQs',
    'maps-data': 'Maps and data',
    'ai-tools': 'AI study tools',
    apps: 'Apps',
};
