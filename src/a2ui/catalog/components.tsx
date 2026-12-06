'use client';

/**
 * React implementations of the aspirant catalog. Phone first: every control is at least 44 px,
 * the main button of ContinueCard is 56 px, nothing depends on hover, and text uses the design
 * tokens so light, dark and accent themes apply without extra work.
 *
 * Each component shows a skeleton while its bound values have not arrived yet (data model not
 * loaded), so a surface never flashes empty text.
 */
import { createComponentImplementation } from '@a2ui/react';
import { useCallback, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { FOCUS_RING, Icon, cx, useDockOffset } from '@/design-kit/ui';
import {
    ContinueCardApi,
    FeatureTileApi,
    IntroCarouselApi,
    IntroSlideApi,
    ResourceTileApi,
    SplitLayoutApi,
    SectionHeaderApi,
    StackApi,
    StatChipApi,
    TileGridApi,
} from './schemas';
import type {
    ChildRef,
    ContinueCardProps,
    FeatureTileProps,
    IntroCarouselProps,
    IntroSlideProps,
    ResourceTileProps,
    SplitLayoutProps,
    SectionHeaderProps,
    StackProps,
    StatChipProps,
    TileGridProps,
    Tone,
} from './props';


const TONE_BG: Record<Tone, string> = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
    neutral: 'bg-surface-2 text-muted',
};

const GAP = { sm: 'gap-2', md: 'gap-4', lg: 'gap-6' } as const;
const TILE_MIN = { sm: '140px', md: '220px', lg: '320px' } as const;

function Bone({ className }: { className: string }) {
    return <span aria-hidden="true" className={cx('block animate-pulse rounded-control bg-surface-2', className)} />;
}

/**
 * On phones a docked ContinueCard leaves nothing in the flow, so its wrapper cancels the gap that
 * follows it. Literal class names so Tailwind generates them.
 */
const DOCK_GAP_FIX = {
    sm: 'max-sm:has-[[data-dock]]:-mb-2',
    md: 'max-sm:has-[[data-dock]]:-mb-4',
    lg: 'max-sm:has-[[data-dock]]:-mb-6',
} as const;

function renderChildren(
    children: ChildRef[] | undefined,
    buildChild: (id: string, basePath?: string) => ReactNode,
    wrapperClass = 'min-w-0',
): ReactNode {
    return (children ?? []).map((c) =>
        typeof c === 'string' ? (
            <div key={c} className={wrapperClass}>{buildChild(c)}</div>
        ) : (
            <div key={`${c.id}@${c.basePath}`} className={wrapperClass}>{buildChild(c.id, c.basePath)}</div>
        ),
    );
}

/** Material Symbols glyph names only; anything else (for example from a bound value) shows `fallback`. */
function glyph(name: string | undefined, fallback: string): string {
    return name && /^[a-z0-9_]{1,40}$/.test(name) ? name : fallback;
}

function ContinueBody({ props }: { props: ContinueCardProps }) {
    return (
        <div className="flex items-start gap-3">
            <span className={cx('flex size-11 shrink-0 items-center justify-center rounded-control', TONE_BG.primary)}>
                <Icon name={glyph(props.icon, 'play_arrow')} className="text-2xl" />
            </span>
            <div className="min-w-0 flex-1">
                {props.eyebrow ? (
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">{props.eyebrow}</p>
                ) : null}
                <h2 className="text-xl font-bold leading-7 text-text">{props.title}</h2>
                {props.subtitle ? <p className="text-sm text-muted">{props.subtitle}</p> : null}
                {props.meta ? <p className="mt-1 text-sm tabular-nums text-muted">{props.meta}</p> : null}
            </div>
        </div>
    );
}

/** The phone bar above the tab bar. Publishes its height as --dock-h so toasts and nudges stay clear of it. */
function DockBar({ children }: { children: ReactNode }) {
    const ref = useRef<HTMLElement>(null);
    useDockOffset(ref);
    return (
        <section
            ref={ref}
            aria-label="Continue"
            data-dock="continue"
            className={cx(
                'fixed inset-x-2 z-30 rounded-card border border-border bg-surface p-2 pl-3 shadow-float sm:hidden',
                'bottom-[calc(var(--bottom-nav-h,3.5rem)+env(safe-area-inset-bottom)+0.5rem)]',
            )}
        >
            {children}
        </section>
    );
}
function ContinueButton({ props, className }: { props: ContinueCardProps; className?: string }) {
    return (
        <button
            type="button"
            onClick={() => void props.onPress?.()}
            className={cx(
                'flex min-h-14 items-center justify-center gap-2 rounded-control bg-primary px-5 text-base font-semibold text-on-primary',
                'active:opacity-90',
                FOCUS_RING,
                className,
            )}
        >
            <Icon name="play_arrow" className="text-2xl" />
            {props.buttonLabel}
        </button>
    );
}

/**
 * The one thing to do next. With placement "dock", phones get a compact bar fixed just above
 * the tab bar (the thumb zone), visible at every scroll position. The page must keep its end clear
 * of the bar (HomeSurface adds bottom padding on phones). From 640 px it is a normal card.
 */
export const ContinueCard = createComponentImplementation(ContinueCardApi, ({ props: raw }) => {
    const props = raw as unknown as ContinueCardProps;
    const ready = props.title !== undefined && props.buttonLabel !== undefined;
    const card = (
        <section
            aria-label="Continue"
            className={cx('rounded-card border border-border bg-surface p-4 sm:p-5', props.placement === 'dock' && 'hidden sm:block')}
        >
            {ready ? (
                <div className="flex flex-col gap-4">
                    <ContinueBody props={props} />
                    <ContinueButton props={props} className="w-full sm:w-auto sm:self-start" />
                </div>
            ) : (
                <div className="flex flex-col gap-3" aria-busy="true">
                    <Bone className="h-4 w-24" />
                    <Bone className="h-6 w-3/4" />
                    <Bone className="h-14 w-full" />
                </div>
            )}
        </section>
    );
    if (props.placement !== 'dock') return card;
    return (
        <>
            {card}
            <DockBar>
                {ready ? (
                    <div className="flex items-center gap-3">
                        <div className="min-w-0 flex-1">
                            {props.eyebrow ? (
                                <p className="truncate text-xs font-semibold uppercase tracking-wide text-primary">{props.eyebrow}</p>
                            ) : null}
                            <p className="truncate text-base font-semibold text-text">{props.title}</p>
                        </div>
                        <ContinueButton props={props} className="shrink-0" />
                    </div>
                ) : (
                    <div className="flex items-center gap-3" aria-busy="true">
                        <Bone className="h-10 flex-1" />
                        <Bone className="h-14 w-28" />
                    </div>
                )}
            </DockBar>
        </>
    );
});

export const FeatureTile = createComponentImplementation(FeatureTileApi, ({ props: raw }) => {
    const props = raw as unknown as FeatureTileProps;

    if (props.title === undefined) return <Bone className="h-24 w-full" />;
    const tone: Tone = props.tone && Object.hasOwn(TONE_BG, props.tone) ? (props.tone as Tone) : 'primary';
    return (
        <button
            type="button"
            onClick={() => void props.onPress?.()}
            className={cx(
                'relative flex min-h-24 w-full flex-col items-start gap-2 rounded-card border border-border bg-surface p-3 text-left',
                'active:bg-surface-2 [@media(hover:hover)]:hover:bg-surface-2',
                FOCUS_RING,
            )}
        >
            <span className={cx('flex size-10 items-center justify-center rounded-control', TONE_BG[tone])}>
                <Icon name={glyph(props.icon, 'apps')} className="text-2xl" />
            </span>
            <span className="min-w-0">
                <span className="block text-base font-semibold leading-5 text-text">{props.title}</span>
                {props.description ? (
                    <span className="mt-0.5 line-clamp-2 block text-sm leading-5 text-muted">{props.description}</span>
                ) : null}
            </span>
            {props.badge ? (
                <span className="absolute right-3 top-3 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold tabular-nums text-on-primary">
                    {props.badge}
                </span>
            ) : null}
        </button>
    );
});

export const ResourceTile = createComponentImplementation(ResourceTileApi, ({ props: raw }) => {
    const props = raw as unknown as ResourceTileProps;

    if (props.title === undefined) return <Bone className="h-14 w-full" />;
    const pinned = props.pinned === true;
    return (
        <div className="flex min-h-14 items-center rounded-card border border-border bg-surface">
            <button
                type="button"
                onClick={() => void props.onPress?.()}
                className={cx(
                    'flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-card py-2 pl-3 pr-1 text-left',
                    'active:bg-surface-2 [@media(hover:hover)]:hover:bg-surface-2',
                    FOCUS_RING,
                )}
            >
                <span className={cx('flex size-10 shrink-0 items-center justify-center rounded-control', TONE_BG.neutral)}>
                    <Icon name={glyph(props.icon, 'link')} className="text-2xl" />
                </span>
                <span className="min-w-0">
                    <span className="block truncate text-base font-semibold text-text">{props.title}</span>
                    {props.subtitle ? <span className="block truncate text-sm text-muted">{props.subtitle}</span> : null}
                </span>
            </button>
            {props.onTogglePin ? (
                <button
                    type="button"
                    aria-pressed={pinned}
                    aria-label={`${pinned ? 'Unpin' : 'Pin'} ${props.title}`}
                    onClick={() => void props.onTogglePin?.()}
                    className={cx(
                        'mr-1 flex size-11 shrink-0 items-center justify-center rounded-control',
                        pinned ? 'text-primary' : 'text-muted',
                        FOCUS_RING,
                    )}
                >
                    <Icon name={pinned ? 'bookmark_added' : 'bookmark_add'} className="text-2xl" />
                </button>
            ) : null}
        </div>
    );
});

export const StatChip = createComponentImplementation(StatChipApi, ({ props: raw }) => {
    const props = raw as unknown as StatChipProps;

    if (props.value === undefined || props.label === undefined) return <Bone className="h-12 w-full" />;
    const tone: Tone = props.tone ?? 'neutral';
    return (
        <div className="flex min-h-12 items-center gap-2 rounded-control bg-surface-2 px-3 py-2">
            {props.icon ? <Icon name={glyph(props.icon, 'info')} className={cx('text-xl', TONE_BG[tone].split(' ')[1])} /> : null}
            <div className="min-w-0">
                <p className="text-lg font-bold leading-6 tabular-nums text-text">{props.value}</p>
                <p className="truncate text-xs leading-4 text-muted">{props.label}</p>
            </div>
        </div>
    );
});

export const SectionHeader = createComponentImplementation(SectionHeaderApi, ({ props: raw }) => {
    const props = raw as unknown as SectionHeaderProps;

    if (props.title === undefined) return <Bone className="h-6 w-32" />;
    return (
        <div className="flex min-h-11 items-center justify-between gap-2">
            <div className="min-w-0">
                <h2 className="text-base font-bold text-text">{props.title}</h2>
                {props.description ? <p className="text-sm text-muted">{props.description}</p> : null}
            </div>
            {props.actionLabel && props.onAction ? (
                <button
                    type="button"
                    onClick={() => void props.onAction?.()}
                    className={cx(
                        'inline-flex min-h-11 shrink-0 items-center rounded-control px-2 text-sm font-semibold text-primary',
                        '[@media(hover:hover)]:hover:bg-surface-2',
                        FOCUS_RING,
                    )}
                >
                    {props.actionLabel}
                </button>
            ) : null}
        </div>
    );
});

export const TileGrid = createComponentImplementation(TileGridApi, ({ props: raw, buildChild }) => {
    const props = raw as unknown as TileGridProps;
    return (
    <div
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(${TILE_MIN[props.size ?? 'md']}, 100%), 1fr))` }}
    >
        {renderChildren(props.children, buildChild)}
    </div>
    );
});

export const Stack = createComponentImplementation(StackApi, ({ props: raw, buildChild }) => {
    const props = raw as unknown as StackProps;
    return (
    <div className={cx('flex', props.direction === 'row' ? 'flex-row flex-wrap items-stretch' : 'flex-col', GAP[props.gap ?? 'md'])}>
        {renderChildren(props.children, buildChild, cx('min-w-0', props.direction !== 'row' && DOCK_GAP_FIX[props.gap ?? 'md']))}
    </div>
    );
});

export const IntroSlide = createComponentImplementation(IntroSlideApi, ({ props: raw }) => {
    const props = raw as unknown as IntroSlideProps;
    const tone: Tone = props.tone ?? 'primary';
    return (
        <div className="flex min-h-72 flex-col items-start gap-4 px-1 py-2">
            <span className={cx('flex size-14 items-center justify-center rounded-card', TONE_BG[tone])}>
                <Icon name={glyph(props.icon, 'info')} className="text-[32px]" />
            </span>
            <div>
                <h3 className="text-xl font-bold leading-7 text-text">{props.title}</h3>
                <p className="mt-1 text-base leading-6 text-muted">{props.body}</p>
            </div>
            {props.points?.length ? (
                <ul className="flex flex-col gap-2">
                    {props.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2 text-base leading-6 text-text">
                            <Icon name="check_circle" className="mt-0.5 text-xl text-success" />
                            {pt}
                        </li>
                    ))}
                </ul>
            ) : null}
        </div>
    );
});

function prefersReducedMotion(): boolean {
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

/**
 * Swipeable slides (CSS scroll snap, so touch swipe is native) with dots, Back and Next.
 * Arrow keys move between slides. The last slide's button runs onFinish.
 */
export const IntroCarousel = createComponentImplementation(IntroCarouselApi, ({ props: raw, buildChild }) => {
    const props = raw as unknown as IntroCarouselProps;
    const slides = props.children ?? [];
    const count = slides.length;
    const [index, setIndex] = useState(0);
    const track = useRef<HTMLDivElement>(null);

    const go = useCallback(
        (next: number) => {
            const i = Math.max(0, Math.min(count - 1, next));
            setIndex(i);
            const el = track.current;
            el?.scrollTo?.({ left: i * el.clientWidth, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        },
        [count],
    );

    const onScroll = () => {
        const el = track.current;
        if (!el || !el.clientWidth) return;
        const i = Math.round(el.scrollLeft / el.clientWidth);
        if (i !== index) setIndex(Math.max(0, Math.min(count - 1, i)));
    };

    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            go(index + 1);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            go(index - 1);
        }
    };

    const last = index >= count - 1;
    return (
        <div role="region" aria-roledescription="carousel" aria-label="App tour" onKeyDown={onKeyDown} className="flex flex-col gap-4">
            <div
                ref={track}
                onScroll={onScroll}
                // Focusable so keyboard users can scroll it; arrow keys move between slides.
                tabIndex={0}
                aria-label="Slides. Use the left and right arrow keys to move."
                className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-card [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
                {slides.map((c, i) => {
                    const id = typeof c === 'string' ? c : c.id;
                    const base = typeof c === 'string' ? undefined : c.basePath;
                    return (
                        <div
                            key={`${id}@${base ?? ''}`}
                            role="group"
                            aria-roledescription="slide"
                            aria-label={`${i + 1} of ${count}`}
                            aria-hidden={i !== index}
                            className="w-full shrink-0 snap-center"
                        >
                            {buildChild(id, base)}
                        </div>
                    );
                })}
            </div>
            <p className="sr-only" aria-live="polite">{`Slide ${index + 1} of ${count}`}</p>
            <div className="flex items-center justify-center">
                {slides.map((c, i) => (
                    <button
                        key={typeof c === 'string' ? c : c.id + i}
                        type="button"
                        aria-label={`Go to slide ${i + 1}`}
                        aria-current={i === index ? 'step' : undefined}
                        onClick={() => go(i)}
                        className={cx('flex size-11 items-center justify-center rounded-full', FOCUS_RING)}
                    >
                        <span aria-hidden="true" className={cx('block h-2 rounded-full transition-all', i === index ? 'w-6 bg-primary' : 'w-2 bg-border')} />
                    </button>
                ))}
            </div>
            <div className="flex gap-2">
                {index > 0 ? (
                    <button
                        type="button"
                        onClick={() => go(index - 1)}
                        className={cx('min-h-14 flex-1 rounded-control border border-border bg-surface px-4 text-base font-semibold text-text', FOCUS_RING)}
                    >
                        Back
                    </button>
                ) : null}
                <button
                    type="button"
                    onClick={() => (last ? void props.onFinish?.() : go(index + 1))}
                    className={cx('min-h-14 flex-[2] rounded-control bg-primary px-4 text-base font-semibold text-on-primary', FOCUS_RING)}
                >
                    {last ? props.finishLabel : 'Next'}
                </button>
            </div>
        </div>
    );
});

/**
 * Two columns from 1024 px (2:1), one column below with main first. Keeps the phone order the
 * same as the reading order on wide screens. Each column is a Stack with the large gap.
 */
export const SplitLayout = createComponentImplementation(SplitLayoutApi, ({ props: raw, buildChild }) => {
    const props = raw as unknown as SplitLayoutProps;
    const column = cx('flex min-w-0 flex-col', GAP.lg);
    return (
        <div className={cx('grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start', GAP.lg)}>
            <div className={column}>{renderChildren(props.main, buildChild, cx('min-w-0', DOCK_GAP_FIX.lg))}</div>
            <div className={column}>{renderChildren(props.side, buildChild)}</div>
        </div>
    );
});
