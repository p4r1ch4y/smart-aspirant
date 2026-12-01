'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { addTarget, createCustomExam, setActiveTargetId, setSetting, useTargets } from '@/db';
import type { Target } from '@/db/types';
import { CATALOG, FAMILY_LABELS } from '@/data/exams/catalog';
import { nextExamDate } from '@/domain/exam/selectors';
import { Button, Card, Chip, Icon, cx } from '@/design-kit/ui';
import { CustomExamSheet } from '@/components/exams/CustomExamSheet';
import { ExamEditorSheet, type ExamEditorTarget } from '@/components/exams/ExamEditorSheet';
import { checkOptionalDate, errorMessage, formatDateKey, groupByFamily } from '@/components/exams/helpers';
import { Field, INPUT_CLASS, Skeleton } from '@/components/exams/ui';
import { useCatalogPacks } from '@/components/exams/useCatalogPacks';
import { toLocalDateKey } from '@/utils/date';

const STEPS = 5;
const BLANK_TARGET = { cycleYear: null, stageFocus: null, dateOverride: null } as const;

interface CustomPick {
    key: string;
    name: string;
    date: string | null;
    researchWithAi?: boolean;
}

function Dots({ step }: { step: number }) {
    return (
        <ol aria-label={`Step ${step + 1} of ${STEPS}`} className="flex items-center justify-center gap-2">
            {Array.from({ length: STEPS }, (_, i) => (
                <li
                    key={i}
                    aria-current={i === step ? 'step' : undefined}
                    className={cx('h-2.5 rounded-full transition-all', i === step ? 'w-8 bg-primary' : i < step ? 'w-2.5 bg-primary/50' : 'w-2.5 bg-border')}
                />
            ))}
        </ol>
    );
}

export function Wizard() {
    const router = useRouter();
    const targets = useTargets();
    const packs = useCatalogPacks();
    const [step, setStep] = useState(0);
    const [name, setName] = useState('');
    const [picked, setPicked] = useState<string[]>([]);
    const [customs, setCustoms] = useState<CustomPick[]>([]);
    const [dates, setDates] = useState<Record<string, string>>({});
    const [customOpen, setCustomOpen] = useState(false);
    const [reviews, setReviews] = useState<ExamEditorTarget[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const today = toLocalDateKey();
    const addedIds = new Set((targets ?? []).map(t => t.examId));
    const hasTargets = (targets?.length ?? 0) > 0;
    const nothingPicked = picked.length === 0 && customs.length === 0;

    const toggle = (id: string) =>
        setPicked(cur => (cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id]));

    const markDoneAndLeave = async () => {
        await setSetting('onboarding.done', true);
        router.push('/dashboard');
    };

    const skip = async () => {
        setBusy(true);
        setError(null);
        try {
            await markDoneAndLeave();
        } catch (e) {
            setError(errorMessage(e));
            setBusy(false);
        }
    };

    const finish = async () => {
        setError(null);
        const ownDate = (key: string) => checkOptionalDate(dates[key] ?? '', today);
        for (const key of [...picked, ...customs.map(c => c.key)]) {
            const res = ownDate(key);
            if (!res.ok) {
                setError(res.error);
                return;
            }
        }
        setBusy(true);
        try {
            const created: Target[] = [];
            const queue: ExamEditorTarget[] = [];
            for (const id of picked) {
                const res = ownDate(id);
                created.push(await addTarget({ examId: id, dateOverride: res.ok ? res.value : null }));
            }
            for (const c of customs) {
                const res = ownDate(c.key);
                const chosenDate = res.ok ? res.value : null;
                const exam = await createCustomExam({ name: c.name, date: chosenDate });
                if (c.researchWithAi) queue.push(exam);
                created.push(exam.target);
            }
            if (name.trim()) await setSetting('profile.name', name.trim());
            if (created[0]) await setActiveTargetId(created[0].id);
            await setSetting('onboarding.done', true);
            if (queue.length) setReviews(queue);
            else router.push('/dashboard');
        } catch (e) {
            setError(errorMessage(e));
            setBusy(false);
        }
    };

    const next = () => {
        setError(null);
        if (step === 2 && nothingPicked && !hasTargets) {
            setError('Pick at least one exam, or skip for now.');
            return;
        }
        setStep(s => Math.min(STEPS - 1, s + 1));
    };

    return (
        <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-6 px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-[calc(1.5rem+env(safe-area-inset-top))] sm:px-6 sm:py-10">
            <div className="flex items-center justify-between gap-3">
                <span className="text-lg font-bold text-primary">Smart Aspirant</span>
                <Button variant="ghost" onClick={skip} disabled={busy}>Skip</Button>
            </div>
            <Dots step={step} />

            <main className="flex-1 space-y-4">
                {step === 0 ? (
                    <Card className="space-y-4 text-center sm:py-10">
                        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary/15 text-primary">
                            <Icon name="menu_book" className="text-4xl" />
                        </span>
                        <h1 className="text-3xl font-extrabold text-text">Welcome</h1>
                        <p className="text-lg text-text">
                            No account needed. Your plans stay on this device. AI is optional and uses your own key.
                        </p>
                        {hasTargets ? (
                            <p className="text-base text-muted">You already have exams set up. You can add more here.</p>
                        ) : null}
                    </Card>
                ) : null}

                {step === 1 ? (
                    <Card className="space-y-4">
                        <h1 className="text-2xl font-bold text-text">What should we call you?</h1>
                        <Field label="Your name (optional)" htmlFor="onb-name">
                            <input
                                id="onb-name"
                                className={INPUT_CLASS}
                                value={name}
                                maxLength={60}
                                autoComplete="given-name"
                                onChange={e => setName(e.target.value)}
                            />
                        </Field>
                    </Card>
                ) : null}

                {step === 2 ? (
                    <Card className="space-y-4">
                        <h1 className="text-2xl font-bold text-text">Pick your exams</h1>
                        <p className="text-base text-muted">Choose one or more. You can change this any time.</p>
                        {packs === undefined || targets === undefined ? (
                            <Skeleton className="h-40 w-full" />
                        ) : (
                            groupByFamily(CATALOG).map(group => (
                                <div key={group.family} className="space-y-1">
                                    <h2 className="text-sm font-semibold text-muted">{FAMILY_LABELS[group.family]}</h2>
                                    <div className="flex flex-wrap gap-x-2">
                                        {group.entries.map(e => {
                                            const unavailable = packs[e.id]?.status !== 'ready';
                                            const added = addedIds.has(e.id);
                                            return (
                                                <Chip
                                                    key={e.id}
                                                    selected={picked.includes(e.id)}
                                                    disabled={unavailable || added}
                                                    onClick={() => toggle(e.id)}
                                                >
                                                    {e.shortName}
                                                    {added ? ' (added)' : unavailable ? ' (soon)' : ''}
                                                </Chip>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))
                        )}
                        <div className="space-y-1">
                            <h2 className="text-sm font-semibold text-muted">Other</h2>
                            <div className="flex flex-wrap gap-x-2">
                                {customs.map(c => (
                                    <Chip
                                        key={c.key}
                                        selected
                                        icon="close"
                                        aria-label={`Remove ${c.name}`}
                                        onClick={() => setCustoms(cur => cur.filter(x => x.key !== c.key))}
                                    >
                                        {c.name}
                                    </Chip>
                                ))}
                                <Chip icon="add" onClick={() => setCustomOpen(true)}>Other / state exam</Chip>
                            </div>
                        </div>
                    </Card>
                ) : null}

                {step === 3 ? (
                    <Card className="space-y-4">
                        <h1 className="text-2xl font-bold text-text">Exam dates</h1>
                        {nothingPicked ? (
                            <p className="text-base text-muted">No new exams picked. You can set dates later on the Exams screen.</p>
                        ) : (
                            <ul className="space-y-4">
                                {picked.map(id => {
                                    const entry = CATALOG.find(e => e.id === id);
                                    const state = packs?.[id];
                                    const pack = state?.status === 'ready' ? state.pack : null;
                                    const official = nextExamDate(BLANK_TARGET, pack, today);
                                    return (
                                        <li key={id} className="space-y-1.5">
                                            <p className="text-base font-semibold text-text">{entry?.shortName ?? id}</p>
                                            {official ? (
                                                <p className="text-sm text-muted">
                                                    Official date: <span className="font-medium text-text">{formatDateKey(official.date)}</span>
                                                    {official.stageShortName ? ` (${official.stageShortName})` : ''}
                                                </p>
                                            ) : (
                                                <Field label="Your exam date (optional)" htmlFor={`onb-date-${id}`}>
                                                    <input
                                                        id={`onb-date-${id}`}
                                                        type="date"
                                                        min={today}
                                                        className={INPUT_CLASS}
                                                        value={dates[id] ?? ''}
                                                        onChange={e => setDates(d => ({ ...d, [id]: e.target.value }))}
                                                    />
                                                </Field>
                                            )}
                                        </li>
                                    );
                                })}
                                {customs.map(c => (
                                    <li key={c.key} className="space-y-1.5">
                                        <p className="text-base font-semibold text-text">{c.name}</p>
                                        <Field label="Your exam date (optional)" htmlFor={`onb-date-${c.key}`}>
                                            <input
                                                id={`onb-date-${c.key}`}
                                                type="date"
                                                min={today}
                                                className={INPUT_CLASS}
                                                value={dates[c.key] ?? ''}
                                                onChange={e => setDates(d => ({ ...d, [c.key]: e.target.value }))}
                                            />
                                        </Field>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>
                ) : null}

                {step === 4 ? (
                    <Card className="space-y-4 text-center sm:py-10">
                        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-success/15 text-success">
                            <Icon name="check_circle" className="text-4xl" />
                        </span>
                        <h1 className="text-3xl font-extrabold text-text">{name.trim() ? `All set, ${name.trim()}` : 'All set'}</h1>
                        <p className="text-base text-muted">
                            {nothingPicked
                                ? 'No new exams to add. Head to Today whenever you are ready.'
                                : `We will add ${picked.length + customs.length} exam${picked.length + customs.length === 1 ? '' : 's'} and open Today. The first one you picked becomes your active exam.`}
                        </p>
                    </Card>
                ) : null}

                {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
                {hasTargets ? (
                    <p className="text-center">
                        <Link href="/dashboard" className="inline-flex min-h-11 items-center text-base font-semibold text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                            Go to Today
                        </Link>
                    </p>
                ) : null}
            </main>

            <div className="flex items-center justify-between gap-3">
                <Button variant="secondary" size="lg" icon="arrow_back" onClick={() => { setError(null); setStep(s => Math.max(0, s - 1)); }} disabled={step === 0 || busy}>
                    Back
                </Button>
                {step < STEPS - 1 ? (
                    <Button size="lg" onClick={next}>{step === 0 ? 'Get started' : 'Next'}</Button>
                ) : (
                    <Button size="lg" icon="rocket_launch" onClick={finish} loading={busy}>Go to Today</Button>
                )}
            </div>

            <CustomExamSheet
                open={customOpen}
                onClose={() => setCustomOpen(false)}
                submitLabel="Add exam"
                onSubmit={(n, d, opts) => {
                    const key = `custom-${customs.length}-${n}`;
                    setCustoms(cur => [...cur, { key, name: n, date: d, researchWithAi: opts?.researchWithAi }]);
                    if (d) setDates(cur => ({ ...cur, [key]: d }));
                }}
            />
            {reviews[0] ? (
                <ExamEditorSheet
                    key={reviews[0].pack.id}
                    {...reviews[0]}
                    mode="research"
                    onClose={() => {
                        if (reviews.length > 1) setReviews(reviews.slice(1));
                        else {
                            setReviews([]);
                            router.push('/dashboard');
                        }
                    }}
                />
            ) : null}
        </div>
    );
}
