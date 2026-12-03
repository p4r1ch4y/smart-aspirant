import type { StudyTip } from '@/data/studyTips';

export type TipCategory = StudyTip['category'];

/**
 * One look per study technique category, deliberately independent of the user's accent colour
 * so categories stay easy to tell apart whatever accent is chosen.
 * Icon names are checked against the official Material Symbols list: an unknown name renders as
 * plain text. Tile gradients keep white icons at 3:1 or better; chips meet AA in both modes.
 * Class strings are written out in full so Tailwind can find them.
 */
export const CATEGORY_STYLE: Record<TipCategory, { icon: string; label: string; tile: string; chip: string }> = {
    mindset: {
        icon: 'psychology',
        label: 'Mindset',
        tile: 'from-violet-500 to-indigo-600',
        chip: 'bg-violet-100 text-violet-800 dark:bg-violet-400/15 dark:text-violet-200',
    },
    strategy: {
        icon: 'route',
        label: 'Strategy',
        tile: 'from-sky-600 to-blue-700',
        chip: 'bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-200',
    },
    execution: {
        icon: 'bolt',
        label: 'Execution',
        tile: 'from-rose-500 to-pink-700',
        chip: 'bg-rose-100 text-rose-800 dark:bg-rose-400/15 dark:text-rose-200',
    },
    wellbeing: {
        icon: 'spa',
        label: 'Wellbeing',
        tile: 'from-emerald-600 to-teal-700',
        chip: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200',
    },
};

/** Classes for the rounded gradient tile that holds a category icon. Size classes come from the caller. */
export const TILE_BASE =
    'flex shrink-0 items-center justify-center rounded-xl bg-linear-to-br text-white shadow-sm ring-1 ring-inset ring-white/15';
