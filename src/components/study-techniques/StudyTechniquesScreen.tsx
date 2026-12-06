'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { PageAction } from '@/components/pageAction/PageAction';
import { techniquesAction } from '@/a2ui/surfaces/featureActions';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { STUDY_TIPS, type StudyTip } from '@/data/studyTips';
import { updateTipProgress, useAllTipProgress, useTipProgress } from '@/db';
import { Button, Card, Chip, EmptyState, FOCUS_RING, Icon, cx } from '@/design-kit/ui';
import { CATEGORY_STYLE, TILE_BASE } from './categoryStyle';

type Category = StudyTip['category'];
type Difficulty = StudyTip['difficulty'];

const BASE_PATH = '/study-techniques';
const categories: readonly Category[] = ['mindset', 'strategy', 'execution', 'wellbeing'];
const difficulties: readonly Difficulty[] = ['beginner', 'intermediate', 'advanced'];

const tipHref = (id: string) => `${BASE_PATH}?tip=${encodeURIComponent(id)}`;

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
    const id = `filter-${label.toLowerCase()}`;
    return (
        <div role="group" aria-labelledby={id}>
            <p id={id} className="mb-1 text-sm font-semibold text-text">
                {label}
            </p>
            <div className="flex flex-wrap gap-x-2">{children}</div>
        </div>
    );
}

function TipDetail({ tip, onClose }: { tip: StudyTip; onClose: () => void }) {
    const progress = useTipProgress(tip.id);
    const loading = progress === undefined;
    const rating = progress?.rating ?? null;
    const checked = progress?.checkedSteps ?? [];
    const saved = progress?.savedAt != null;
    const using = progress?.markedAsComplete ?? false;
    const headingRef = useRef<HTMLHeadingElement>(null);
    const rootRef = useRef<HTMLElement>(null);

    useEffect(() => {
        rootRef.current?.scrollIntoView({ block: 'start' });
        headingRef.current?.focus({ preventScroll: true });
    }, [tip.id]);

    const toggleStep = (i: number) => {
        const next = checked.includes(i) ? checked.filter((n) => n !== i) : [...checked, i].sort((a, b) => a - b);
        void updateTipProgress(tip.id, { checkedSteps: next });
    };

    return (
        <section ref={rootRef} aria-labelledby="tip-heading" className="scroll-mt-20">
            <Card className="p-5 sm:p-6">
                <Button variant="ghost" icon="arrow_back" onClick={onClose} className="mb-4 -ml-2">
                    Back to all techniques
                </Button>

                <div className="mb-5 flex items-start gap-4">
                    <span className={cx(TILE_BASE, 'size-14 rounded-2xl', CATEGORY_STYLE[tip.category].tile)}>
                        <Icon name={CATEGORY_STYLE[tip.category].icon} className="text-3xl" />
                    </span>
                    <div className="min-w-0 flex-1">
                        <h2 id="tip-heading" ref={headingRef} tabIndex={-1} className="text-2xl font-bold text-text outline-none sm:text-3xl">
                            {tip.title}
                        </h2>
                        <p className="mt-2 text-base text-muted">{tip.summary}</p>
                        <div className="mt-3 flex flex-wrap gap-2 text-sm font-medium capitalize">
                            <span className={cx('rounded-full px-3 py-1', CATEGORY_STYLE[tip.category].chip)}>{CATEGORY_STYLE[tip.category].label}</span>
                            <span className="rounded-full bg-surface-2 px-3 py-1 text-text">{tip.difficulty}</span>
                            <span className="rounded-full bg-surface-2 px-3 py-1 normal-case text-text">{tip.estimatedTimeToMastery} days to master</span>
                        </div>
                    </div>
                </div>

                <div className="mb-6 flex flex-wrap gap-2">
                    <Button
                        variant={saved ? 'primary' : 'secondary'}
                        icon={saved ? 'bookmark_added' : 'bookmark'}
                        aria-pressed={saved}
                        disabled={loading}
                        onClick={() => void updateTipProgress(tip.id, { savedAt: saved ? null : Date.now() })}
                    >
                        {saved ? 'Saved' : 'Save'}
                    </Button>
                    <Button
                        variant={using ? 'primary' : 'secondary'}
                        icon={using ? 'check_circle' : 'task_alt'}
                        aria-pressed={using}
                        disabled={loading}
                        onClick={() => void updateTipProgress(tip.id, { markedAsComplete: !using })}
                    >
                        I use this now
                    </Button>
                    {tip.relatedFeatures.includes('focus') ? (
                        <Button href="/tracker" variant="secondary" icon="timer">
                            Try it in Focus
                        </Button>
                    ) : null}
                    {tip.action ? (
                        <Button href={tip.action.href} variant="secondary" icon={tip.action.icon}>
                            {tip.action.label}
                        </Button>
                    ) : null}
                </div>

                <div className="max-w-3xl space-y-6 text-text">
                    <div>
                        <h3 className="mb-2 text-xl font-bold">About this technique</h3>
                        <p className="whitespace-pre-wrap leading-relaxed">{tip.fullContent}</p>
                    </div>

                    <div>
                        <h3 className="mb-2 text-xl font-bold">Benefits</h3>
                        <ul className="space-y-2">
                            {tip.benefits.map((benefit) => (
                                <li key={`${tip.id}-benefit-${benefit}`} className="flex items-start gap-3">
                                    <Icon name="check_circle" className="mt-0.5 text-xl text-success" />
                                    <span>{benefit}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div>
                        <h3 className="mb-2 text-xl font-bold">How to implement</h3>
                        <p className="leading-relaxed">{tip.implementationGuide}</p>
                    </div>

                    <div>
                        <h3 className="mb-2 text-xl font-bold">Implementation checklist</h3>
                        <ul className="rounded-control bg-surface-2 p-2">
                            {tip.checklist.map((item, i) => {
                                const inputId = `${tip.id}-step-${i}`;
                                return (
                                    <li key={inputId}>
                                        <label htmlFor={inputId} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-control p-2 hover:bg-surface">
                                            <input
                                                id={inputId}
                                                type="checkbox"
                                                checked={checked.includes(i)}
                                                disabled={loading}
                                                onChange={() => toggleStep(i)}
                                                className="mt-1 size-5 shrink-0 accent-primary"
                                            />
                                            <span>{item}</span>
                                        </label>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>

                    <div>
                        <h3 id="rate-heading" className="mb-2 text-xl font-bold">
                            Rate this technique
                        </h3>
                        <div role="group" aria-labelledby="rate-heading" className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((n) => (
                                <button
                                    key={`${tip.id}-rate-${n}`}
                                    type="button"
                                    aria-label={`Rate ${n} of 5`}
                                    aria-pressed={rating === n}
                                    disabled={loading}
                                    onClick={() => void updateTipProgress(tip.id, { rating: rating === n ? null : n })}
                                    className={cx(
                                        'flex size-11 items-center justify-center rounded-control transition-colors hover:bg-surface-2 disabled:opacity-50',
                                        FOCUS_RING,
                                        rating !== null && n <= rating ? 'text-warning' : 'text-muted',
                                    )}
                                >
                                    <Icon name="star" className={cx('text-3xl', rating !== null && n <= rating ? '[font-variation-settings:"FILL"_1]' : '[font-variation-settings:"FILL"_0]')} />
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="rounded-control border border-border bg-surface-2 p-4 text-sm">
                        <p>
                            <strong>Source:</strong> {tip.source}
                        </p>
                        <p className="mt-2">
                            <strong>Exam relevance:</strong> {tip.examRelevance}
                        </p>
                    </div>
                </div>
            </Card>
        </section>
    );
}

function TipCard({ tip, view, saved, using }: { tip: StudyTip; view: 'grid' | 'list'; saved: boolean; using: boolean }) {
    const grid = view === 'grid';
    return (
        <Link
            href={tipHref(tip.id)}
            scroll={false}
            className={cx(
                'block rounded-card border border-border bg-surface text-text transition-[border-color,box-shadow] hover:border-primary/60 hover:shadow-float',
                grid ? 'p-5' : 'p-4',
                FOCUS_RING,
            )}
        >
            <div className="flex items-start gap-4">
                <span className={cx(TILE_BASE, CATEGORY_STYLE[tip.category].tile, grid ? 'size-12' : 'size-10')}>
                    <Icon name={CATEGORY_STYLE[tip.category].icon} className="text-2xl" />
                </span>
                <div className="min-w-0 flex-1">
                    <h3 className={cx('font-bold', grid && 'line-clamp-2')}>{tip.title}</h3>
                    <p className={cx('mt-1 text-sm text-muted', grid ? 'line-clamp-3' : 'line-clamp-1')}>{tip.summary}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium capitalize">
                        <span className={cx('rounded-full px-2 py-1', CATEGORY_STYLE[tip.category].chip)}>{CATEGORY_STYLE[tip.category].label}</span>
                        <span className="rounded-full bg-surface-2 px-2 py-1">{tip.difficulty}</span>
                        {grid ? <span className="normal-case text-muted">{tip.estimatedTimeToMastery} days to master</span> : null}
                        {saved ? (
                            <span className="inline-flex items-center gap-1 normal-case text-muted">
                                <Icon name="bookmark" className="text-base" />
                                Saved
                            </span>
                        ) : null}
                        {using ? (
                            <span className="inline-flex items-center gap-1 normal-case text-muted">
                                <Icon name="check_circle" className="text-base" />
                                In use
                            </span>
                        ) : null}
                    </div>
                </div>
                <Icon name="arrow_forward" className="text-xl text-muted" />
            </div>
        </Link>
    );
}

const TRY_NOW = techniquesAction();

export function StudyTechniquesScreen() {
    const router = useRouter();
    const params = useSearchParams();
    const progress = useAllTipProgress();
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
    const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty | null>(null);
    const [savedOnly, setSavedOnly] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const tipId = params.get('tip');
    const selectedTip = useMemo(() => STUDY_TIPS.find((t) => t.id === tipId) ?? null, [tipId]);

    const filteredTips = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return STUDY_TIPS.filter((tip) => {
            if (selectedCategory && tip.category !== selectedCategory) return false;
            if (selectedDifficulty && tip.difficulty !== selectedDifficulty) return false;
            if (savedOnly && progress?.get(tip.id)?.savedAt == null) return false;
            if (!query) return true;
            return (
                tip.title.toLowerCase().includes(query) ||
                tip.summary.toLowerCase().includes(query) ||
                tip.tags.some((tag) => tag.toLowerCase().includes(query))
            );
        });
    }, [selectedCategory, selectedDifficulty, savedOnly, searchQuery, progress]);

    const clearFilters = () => {
        setSelectedCategory(null);
        setSelectedDifficulty(null);
        setSavedOnly(false);
        setSearchQuery('');
    };

    return (
        // pb-24 on phones keeps the end of the page clear of the docked "Try one now" bar.
        <div className="space-y-5 pb-24 sm:pb-0">
            <div>
                <h1 className="text-3xl font-extrabold lg:text-4xl">Study techniques</h1>
                <p className="mt-1 text-base text-muted">Learning methods you can try for any exam. Pick one and test it for a week.</p>
            </div>

            <PageAction surfaceId="techniques" action={TRY_NOW} />

            {selectedTip ? <TipDetail tip={selectedTip} onClose={() => router.push(BASE_PATH, { scroll: false })} /> : null}

            <Card className="space-y-4">
                <input
                    type="search"
                    name="technique-search"
                    aria-label="Search techniques"
                    placeholder="Search techniques or tags"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={cx('min-h-11 w-full rounded-control border border-border bg-surface px-4 text-base text-text placeholder:text-muted', FOCUS_RING)}
                />

                <div className="grid gap-4 md:grid-cols-2">
                    <FilterGroup label="Category">
                        <Chip selected={selectedCategory === null} onClick={() => setSelectedCategory(null)}>
                            All categories
                        </Chip>
                        {categories.map((cat) => (
                            <Chip key={cat} icon={CATEGORY_STYLE[cat].icon} selected={selectedCategory === cat} onClick={() => setSelectedCategory(cat)}>
                                {CATEGORY_STYLE[cat].label}
                            </Chip>
                        ))}
                    </FilterGroup>
                    <FilterGroup label="Difficulty">
                        <Chip selected={selectedDifficulty === null} onClick={() => setSelectedDifficulty(null)}>
                            All levels
                        </Chip>
                        {difficulties.map((diff) => (
                            <Chip key={diff} selected={selectedDifficulty === diff} onClick={() => setSelectedDifficulty(diff)} className="capitalize">
                                {diff}
                            </Chip>
                        ))}
                    </FilterGroup>
                    <FilterGroup label="Show">
                        <Chip icon="bookmark" selected={savedOnly} onClick={() => setSavedOnly((v) => !v)}>
                            Saved
                        </Chip>
                    </FilterGroup>
                    <FilterGroup label="View">
                        <Chip icon="dashboard" selected={viewMode === 'grid'} onClick={() => setViewMode('grid')}>
                            Grid
                        </Chip>
                        <Chip icon="list" selected={viewMode === 'list'} onClick={() => setViewMode('list')}>
                            List
                        </Chip>
                    </FilterGroup>
                </div>

                <p className="text-sm text-muted" aria-live="polite">
                    Showing {filteredTips.length} of {STUDY_TIPS.length} techniques
                </p>
            </Card>

            {filteredTips.length > 0 ? (
                <div className={viewMode === 'grid' ? 'grid gap-4 md:grid-cols-2 lg:grid-cols-3' : 'space-y-3'}>
                    {filteredTips.map((tip) => (
                        <TipCard
                            key={tip.id}
                            tip={tip}
                            view={viewMode}
                            saved={progress?.get(tip.id)?.savedAt != null}
                            using={progress?.get(tip.id)?.markedAsComplete ?? false}
                        />
                    ))}
                </div>
            ) : (
                <EmptyState
                    icon="search_off"
                    message={savedOnly && progress?.size === 0 ? 'Nothing saved yet. Open a technique and tap Save.' : 'No techniques match. Try different filters or search words.'}
                    action={{ label: 'Clear filters', onClick: clearFilters }}
                />
            )}
        </div>
    );
}

export default StudyTechniquesScreen;
