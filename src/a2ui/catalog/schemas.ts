/**
 * Property schemas (the "API") of the aspirant catalog components. Implementations live in
 * components.tsx. Accessibility (`@accessibility`) is part of the v1.0 envelope, so it is not
 * declared here.
 *
 * zod/v3 is used on purpose: @a2ui/* are built on zod 3, the rest of the app on zod 4.
 */
import { CommonSchemas as RawCommonSchemas } from '@a2ui/web_core/v1_0';
import type { ComponentApi } from '@a2ui/web_core';
import { z } from 'zod/v3';

/**
 * Pairs a name with its schema. The schema is typed loosely at this boundary: the zod 3 types of
 * `zod/v3` and of the nested copy inside @a2ui/* are structurally identical but distinct
 * declarations, and comparing them deeply makes `tsc` run out of memory. Components read their
 * props through the explicit interfaces in `props.ts` instead of through z.infer.
 */
function api(name: string, schema: z.ZodTypeAny): ComponentApi {
    return { name, schema: schema as unknown as ComponentApi['schema'] };
}

/** The A2UI common types, typed as plain zod 3 schemas (see `api`). */
const CommonSchemas = RawCommonSchemas as unknown as Record<
    'DynamicString' | 'DynamicNumber' | 'DynamicBoolean' | 'Action' | 'ChildList' | 'ComponentId',
    z.ZodTypeAny
>;

/** Material Symbols names only: lowercase letters, digits and underscores. */
const IconName = z
    .string()
    .regex(/^[a-z0-9_]{1,40}$/)
    .describe('Material Symbols icon name, for example "play_arrow" or "menu_book".');

const Tone = z.enum(['primary', 'success', 'warning', 'neutral']).describe('Colour accent.');

export const ContinueCardApi = api(
    'ContinueCard',
    z
        .object({
            eyebrow: CommonSchemas.DynamicString.optional().describe('Small label above the title, for example "Spaced review due".'),
            title: CommonSchemas.DynamicString.describe('What to do next, for example the topic name.'),
            subtitle: CommonSchemas.DynamicString.optional().describe('Exam and subject, one line.'),
            meta: CommonSchemas.DynamicString.optional().describe('Short detail such as "25 min".'),
            icon: IconName.optional(),
            buttonLabel: CommonSchemas.DynamicString.describe('Label of the large primary button, for example "Start".'),
            placement: z
                .enum(['inline', 'dock'])
                .optional()
                .describe('dock: on phones the card becomes a bar fixed above the tab bar, in thumb reach; inline from 640px. Use dock for at most one card per surface.'),
            onPress: CommonSchemas.Action.describe('Runs when the button is pressed.'),
            weight: z.number().optional(),
        })
        .strict(),
);

export const FeatureTileApi = api(
    'FeatureTile',
    z
        .object({
            title: CommonSchemas.DynamicString,
            description: CommonSchemas.DynamicString.optional().describe('One line saying what the user gets.'),
            icon: z.union([IconName, CommonSchemas.DynamicString]).describe('Material Symbols icon name, literal or bound.'),
            tone: z.union([Tone, CommonSchemas.DynamicString]).optional().describe('primary, success, warning or neutral; literal or bound. Unknown values show neutral.'),
            badge: CommonSchemas.DynamicString.optional().describe('Small count or label, for example "3 due".'),
            onPress: CommonSchemas.Action,
            weight: z.number().optional(),
        })
        .strict(),
);

export const ResourceTileApi = api(
    'ResourceTile',
    z
        .object({
            title: CommonSchemas.DynamicString,
            subtitle: CommonSchemas.DynamicString.optional().describe('Source or site, for example "NCERT".'),
            icon: CommonSchemas.DynamicString.optional().describe('Material Symbols icon name; may be bound. Invalid names show a link icon.'),
            pinned: CommonSchemas.DynamicBoolean.optional().describe('Whether the resource is saved to the pinned list.'),
            onPress: CommonSchemas.Action.describe('Opens the resource.'),
            onTogglePin: CommonSchemas.Action.optional().describe('Pins or unpins the resource.'),
            weight: z.number().optional(),
        })
        .strict(),
);

export const StatChipApi = api(
    'StatChip',
    z
        .object({
            label: CommonSchemas.DynamicString,
            value: CommonSchemas.DynamicString,
            icon: IconName.optional(),
            tone: Tone.optional(),
            weight: z.number().optional(),
        })
        .strict(),
);

export const SectionHeaderApi = api(
    'SectionHeader',
    z
        .object({
            title: CommonSchemas.DynamicString,
            description: CommonSchemas.DynamicString.optional(),
            actionLabel: CommonSchemas.DynamicString.optional().describe('Text of the link on the right, for example "See all".'),
            onAction: CommonSchemas.Action.optional(),
            weight: z.number().optional(),
        })
        .strict(),
);

export const TileGridApi = api(
    'TileGrid',
    z
        .object({
            children: CommonSchemas.ChildList,
            size: z.enum(['sm', 'md', 'lg']).optional().describe('Minimum tile width: sm 140px, md 220px, lg 320px. Tiles wrap into as many columns as fit.'),
            weight: z.number().optional(),
        })
        .strict(),
);

export const StackApi = api(
    'Stack',
    z
        .object({
            children: CommonSchemas.ChildList,
            gap: z.enum(['sm', 'md', 'lg']).optional().describe('Space between children: sm 8px, md 16px, lg 24px.'),
            direction: z.enum(['column', 'row']).optional().describe('row wraps on narrow screens.'),
            weight: z.number().optional(),
        })
        .strict(),
);

export const SplitLayoutApi = api(
    'SplitLayout',
    z
        .object({
            main: CommonSchemas.ChildList.describe('Wide column (left from 1024px). On narrower screens it comes first.'),
            side: CommonSchemas.ChildList.describe('Narrow column (right from 1024px). On narrower screens it follows main.'),
            weight: z.number().optional(),
        })
        .strict(),
);

export const IntroSlideApi = api(
    'IntroSlide',
    z
        .object({
            icon: IconName,
            title: CommonSchemas.DynamicString,
            body: CommonSchemas.DynamicString.describe('One or two short sentences.'),
            points: z.array(z.string().max(80)).max(4).optional().describe('Up to four short bullet points.'),
            tone: Tone.optional(),
            weight: z.number().optional(),
        })
        .strict(),
);

export const IntroCarouselApi = api(
    'IntroCarousel',
    z
        .object({
            children: CommonSchemas.ChildList.describe('IntroSlide ids, one per slide.'),
            finishLabel: CommonSchemas.DynamicString.describe('Label of the button on the last slide.'),
            onFinish: CommonSchemas.Action,
            weight: z.number().optional(),
        })
        .strict(),
);

export const TONES = ['primary', 'success', 'warning', 'neutral'] as const;
