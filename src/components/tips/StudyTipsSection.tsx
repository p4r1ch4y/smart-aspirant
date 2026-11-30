'use client';

import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { Button, Card, Chip, EmptyState, FOCUS_RING, Icon, Segmented, cx, type SegmentedOption } from '@/design-kit/ui';
import {
    CATEGORY_ICONS,
    CATEGORY_LABELS,
    CATEGORY_ORDER,
    CATEGORY_TINT,
    DIFFICULTY_ICONS,
    DIFFICULTY_LABELS,
    DIFFICULTY_ORDER,
    STUDY_TIPS,
    type StudyTip,
} from '@/data/studyTips';

type ViewMode = 'grid' | 'list';
type CategoryFilter = 'all' | StudyTip['category'];
type DifficultyFilter = 'all' | StudyTip['difficulty'];

interface FilterChip<T extends string> {
    value: T;
    label: string;
    icon?: string;
    count: number;
}

const VIEW_OPTIONS: readonly SegmentedOption<ViewMode>[] = [
    { value: 'grid', label: 'Cards', icon: 'grid_view' },
    { value: 'list', label: 'List', icon: 'view_list' },
];

const CATEGORY_CHIPS: readonly FilterChip<CategoryFilter>[] = [
    { value: 'all', label: 'All', count: STUDY_TIPS.length },
    ...CATEGORY_ORDER.map((category) => ({
        value: category,
        label: CATEGORY_LABELS[category],
        icon: CATEGORY_ICONS[category],
        count: STUDY_TIPS.filter((tip) => tip.category === category).length,
    })),
];

// Levels with no tips are left out so a chip never leads straight to an empty list.
const DIFFICULTY_CHIPS: readonly FilterChip<DifficultyFilter>[] = [
    { value: 'all', label: 'All levels', count: STUDY_TIPS.length },
    ...DIFFICULTY_ORDER.map((level) => ({
        value: level,
        label: DIFFICULTY_LABELS[level],
        icon: DIFFICULTY_ICONS[level],
        count: STUDY_TIPS.filter((tip) => tip.difficulty === level).length,
    })).filter((chip) => chip.count > 0),
];

const detailsId = (tipId: string) => `tip-${tipId}-details`;

export function StudyTipsSection() {
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [category, setCategory] = useState<CategoryFilter>('all');
    const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');
    const [expandedTipId, setExpandedTipId] = useState<string | null>(null);

    const visibleTips = useMemo(
        () =>
            STUDY_TIPS.filter(
                (tip) =>
                    (category === 'all' || tip.category === category) &&
                    (difficulty === 'all' || tip.difficulty === difficulty),
            ),
        [category, difficulty],
    );

    const toggleTip = useCallback((id: string) => {
        setExpandedTipId((current) => (current === id ? null : id));
    }, []);

    const clearFilters = useCallback(() => {
        setCategory('all');
        setDifficulty('all');
    }, []);

    const resultLabel = `Showing ${visibleTips.length} of ${STUDY_TIPS.length} tips`;

    return (
        <div className="space-y-6">
            <header>
                <h1 className="text-2xl font-bold text-text sm:text-3xl">{`${STUDY_TIPS.length} study habits to build`}</h1>
                <p className="mt-1 text-base text-muted">
                    Practical habits for how you prepare for competitive exams. Try them and keep what works for you.
                </p>
            </header>

            <Card className="space-y-4">
                <fieldset className="min-w-0">
                    <legend className="mb-1 text-sm font-semibold text-text">Filter by category</legend>
                    <div className="flex flex-wrap gap-2">
                        {CATEGORY_CHIPS.map((chip) => (
                            <Chip
                                key={chip.value}
                                icon={chip.icon}
                                selected={category === chip.value}
                                onClick={() => setCategory(chip.value)}
                            >
                                {`${chip.label} (${chip.count})`}
                            </Chip>
                        ))}
                    </div>
                </fieldset>

                <fieldset className="min-w-0">
                    <legend className="mb-1 text-sm font-semibold text-text">Filter by difficulty</legend>
                    <div className="flex flex-wrap gap-2">
                        {DIFFICULTY_CHIPS.map((chip) => (
                            <Chip
                                key={chip.value}
                                icon={chip.icon}
                                selected={difficulty === chip.value}
                                onClick={() => setDifficulty(chip.value)}
                            >
                                {chip.value === 'all' ? chip.label : `${chip.label} (${chip.count})`}
                            </Chip>
                        ))}
                    </div>
                </fieldset>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <p aria-live="polite" className="text-sm text-muted">
                        {resultLabel}
                    </p>
                    <Segmented options={VIEW_OPTIONS} value={viewMode} onChange={setViewMode} aria-label="Tips layout" />
                </div>
            </Card>

            <section aria-labelledby="study-tips-list-heading">
                <h2 id="study-tips-list-heading" className="sr-only">
                    Study tips
                </h2>
                {visibleTips.length === 0 ? (
                    <Card>
                        <EmptyState
                            icon="filter_alt_off"
                            message="No tips match these filters."
                            action={{ label: 'Clear filters', onClick: clearFilters }}
                        />
                    </Card>
                ) : viewMode === 'grid' ? (
                    <ul className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {visibleTips.map((tip) => (
                            <li key={tip.id} className="min-w-0">
                                <TipCard tip={tip} open={expandedTipId === tip.id} onToggle={toggleTip} />
                            </li>
                        ))}
                    </ul>
                ) : (
                    <ul className="space-y-3">
                        {visibleTips.map((tip) => (
                            <li key={tip.id}>
                                <TipListItem tip={tip} open={expandedTipId === tip.id} onToggle={toggleTip} />
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}

interface TipViewProps {
    tip: StudyTip;
    open: boolean;
    onToggle: (id: string) => void;
}

function CategoryTile({ category }: { category: StudyTip['category'] }) {
    return (
        <span
            className={cx(
                'flex size-11 shrink-0 items-center justify-center rounded-control border border-border',
                CATEGORY_TINT[category],
            )}
        >
            <Icon name={CATEGORY_ICONS[category]} className="text-2xl text-text" />
        </span>
    );
}

function TipMeta({ tip }: { tip: StudyTip }) {
    return (
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span className="font-semibold text-text">{CATEGORY_LABELS[tip.category]}</span>
            <span>Tip {tip.number}</span>
            <span className="inline-flex items-center gap-1">
                <Icon name={DIFFICULTY_ICONS[tip.difficulty]} className="text-base" />
                {DIFFICULTY_LABELS[tip.difficulty]}
            </span>
        </span>
    );
}

function TipCard({ tip, open, onToggle }: TipViewProps) {
    const panelId = detailsId(tip.id);

    return (
        <Card className="flex flex-col gap-4">
            <div className="flex items-start gap-3">
                <CategoryTile category={tip.category} />
                <div className="min-w-0 flex-1 pt-0.5">
                    <TipMeta tip={tip} />
                </div>
            </div>

            <div>
                <h3 className="text-lg font-bold leading-7 text-text">{tip.title}</h3>
                <p className="mt-1 text-base text-muted">{tip.shortDescription}</p>
            </div>

            {open ? null : (
                <div>
                    <h4 className="text-sm font-semibold text-text">Key benefits</h4>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-6 text-muted">
                        {tip.benefits.slice(0, 2).map((benefit) => (
                            <li key={benefit}>{benefit}</li>
                        ))}
                    </ul>
                </div>
            )}

            <Button
                variant="secondary"
                className="w-full"
                icon={open ? 'expand_less' : 'expand_more'}
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => onToggle(tip.id)}
            >
                Details
                <span className="sr-only"> for {tip.title}</span>
            </Button>

            <TipDetails tip={tip} id={panelId} open={open} />
        </Card>
    );
}

function TipListItem({ tip, open, onToggle }: TipViewProps) {
    const panelId = detailsId(tip.id);

    return (
        <Card>
            <h3>
                <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => onToggle(tip.id)}
                    className={cx('flex min-h-11 w-full items-start gap-3 rounded-control text-left', FOCUS_RING)}
                >
                    <CategoryTile category={tip.category} />
                    <span className="min-w-0 flex-1">
                        <span className="block text-lg font-bold leading-7 text-text">{tip.title}</span>
                        <TipMeta tip={tip} />
                    </span>
                    <Icon name={open ? 'expand_less' : 'expand_more'} className="mt-2 text-2xl text-muted" />
                </button>
            </h3>
            <p className="mt-2 pl-14 text-base text-muted">{tip.shortDescription}</p>
            <TipDetails tip={tip} id={panelId} open={open} className="mt-4" />
        </Card>
    );
}

function TipDetails({ tip, id, open, className }: { tip: StudyTip; id: string; open: boolean; className?: string }) {
    return (
        <div id={id} hidden={!open} className={cx('space-y-4 border-t border-border pt-4', className)}>
            <DetailSection title="Full explanation">
                <p className="text-sm leading-6 text-text">{tip.fullDescription}</p>
            </DetailSection>

            <DetailSection title="Benefits">
                <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-text">
                    {tip.benefits.map((benefit) => (
                        <li key={benefit}>{benefit}</li>
                    ))}
                </ul>
            </DetailSection>

            <DetailSection title="How to implement">
                <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-text">
                    {tip.implementation.map((step) => (
                        <li key={step}>{step}</li>
                    ))}
                </ul>
            </DetailSection>

            <DetailSection title="What to avoid" icon="block" boxed>
                <p className="text-sm leading-6 text-text">{tip.antiPattern}</p>
            </DetailSection>

            <DetailSection title="Example" icon="lightbulb" boxed>
                <p className="text-sm leading-6 text-text">{tip.example}</p>
            </DetailSection>
        </div>
    );
}

function DetailSection({
    title,
    icon,
    boxed,
    children,
}: {
    title: string;
    icon?: string;
    boxed?: boolean;
    children: ReactNode;
}) {
    return (
        <div className={boxed ? 'rounded-control border border-border bg-surface-2 p-3' : undefined}>
            <h4 className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-text">
                {icon ? <Icon name={icon} className="text-lg" /> : null}
                {title}
            </h4>
            {children}
        </div>
    );
}
