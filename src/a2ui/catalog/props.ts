/**
 * Resolved props each aspirant component receives after the A2UI binder has resolved data
 * bindings (strings, booleans) and turned actions into functions. Kept by hand next to
 * schemas.ts; tests/unit/a2uiCatalog.test.ts checks the property names stay in step.
 */
export type Tone = 'primary' | 'success' | 'warning' | 'neutral';
export type Press = () => Promise<void> | void;
export type ChildRef = string | { id: string; basePath: string };

export interface ContinueCardProps {
    eyebrow?: string;
    title?: string;
    subtitle?: string;
    meta?: string;
    icon?: string;
    buttonLabel?: string;
    placement?: 'inline' | 'dock';
    onPress?: Press;
}

export interface FeatureTileProps {
    title?: string;
    description?: string;
    icon?: string;
    /** May come from a binding, so it is checked before use. */
    tone?: Tone | string;
    badge?: string;
    onPress?: Press;
}

export interface ResourceTileProps {
    title?: string;
    subtitle?: string;
    icon?: string;
    pinned?: boolean;
    onPress?: Press;
    onTogglePin?: Press;
}

export interface StatChipProps {
    label?: string;
    value?: string;
    icon?: string;
    tone?: Tone;
}

export interface SectionHeaderProps {
    title?: string;
    description?: string;
    actionLabel?: string;
    onAction?: Press;
}

export interface TileGridProps {
    children?: ChildRef[];
    size?: 'sm' | 'md' | 'lg';
}

export interface StackProps {
    children?: ChildRef[];
    gap?: 'sm' | 'md' | 'lg';
    direction?: 'column' | 'row';
}

export interface IntroSlideProps {
    icon?: string;
    title?: string;
    body?: string;
    points?: string[];
    tone?: Tone;
}

export interface IntroCarouselProps {
    children?: ChildRef[];
    finishLabel?: string;
    onFinish?: Press;
}

export interface SplitLayoutProps {
    main?: ChildRef[];
    side?: ChildRef[];
}
