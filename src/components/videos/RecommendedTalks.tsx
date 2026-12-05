'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { getSetting, setSetting, useSetting } from '@/db';
import {
    RECOMMENDED_TALKS,
    TALK_THEMES,
    WATCHED_SETTING_KEY,
    formatTalkLength,
    lengthRangeMinutes,
    nextUnwatched,
    sanitizeWatched,
    themeOf,
    type RecommendedTalk,
    type TalkThemeId,
} from '@/data/videos/recommendedTalks';
import { Button, Chip, FOCUS_RING, Icon, ProgressBar, cx, useToast } from '@/design-kit/ui';
import { buildEmbedUrl, thumbnailUrl, watchUrl } from '@/utils/youtube';
import { YouTubeFrame } from './YouTubeFrame';

const NO_IDS: readonly string[] = [];
const [SHORTEST_MIN, LONGEST_MIN] = lengthRangeMinutes(RECOMMENDED_TALKS);

const PILLARS = [
    { icon: 'record_voice_over', title: 'Speak clearly', text: 'Interviews, group discussions and every presentation after.' },
    { icon: 'self_improvement', title: 'Carry yourself well', text: 'The confidence you show and the confidence you feel.' },
    { icon: 'groups', title: 'Work with people', text: 'Lead a team, connect with people, be heard.' },
] as const;

const speakerLine = (t: RecommendedTalk) => (t.channel === t.speaker ? t.speaker : `${t.speaker} · ${t.channel}`);

async function saveWatched(id: string, watched: boolean): Promise<void> {
    const current = sanitizeWatched(await getSetting<unknown>(WATCHED_SETTING_KEY, []));
    const next = watched ? sanitizeWatched([...current, id]) : current.filter((x) => x !== id);
    await setSetting(WATCHED_SETTING_KEY, next);
}

function scrollBehavior(): ScrollBehavior {
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

/**
 * Video thumbnail with play button. The image goes through Next's image optimizer, so the
 * browser fetches a resized copy from this app and does not contact YouTube until play is pressed.
 * The theme gradient behind it shows if the thumbnail cannot load (for example offline).
 */
function Poster({ talk, large }: { talk: RecommendedTalk; large?: boolean }) {
    const theme = themeOf(talk.theme);
    const thumb = thumbnailUrl(talk.videoId);
    return (
        <div aria-hidden="true" className={cx('absolute inset-0 overflow-hidden bg-linear-to-br text-left text-white', theme.poster)}>
            {thumb ? (
                <Image
                    src={thumb}
                    alt=""
                    fill
                    sizes={large ? '(min-width: 1024px) 60vw, 100vw' : '(min-width: 1280px) 400px, (min-width: 640px) 50vw, 100vw'}
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
                />
            ) : null}
            <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-black/10" />
            <span
                className={cx(
                    'absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/35 px-2.5 py-1 font-semibold backdrop-blur-sm',
                    large ? 'text-sm' : 'text-xs',
                )}
            >
                <Icon name={theme.icon} className={large ? 'text-lg' : 'text-base'} />
                {theme.label}
            </span>
            <span
                className={cx(
                    'absolute flex items-center justify-center rounded-full bg-white text-black shadow-float transition-transform group-hover:scale-110',
                    large ? 'left-1/2 top-1/2 size-16 -translate-x-1/2 -translate-y-1/2 sm:size-20' : 'left-1/2 top-1/2 size-12 -translate-x-1/2 -translate-y-1/2',
                )}
            >
                <Icon name="play_arrow" className={large ? 'text-4xl sm:text-5xl' : 'text-3xl'} />
            </span>
            <div className={cx('absolute inset-x-0 bottom-0 flex items-end justify-between gap-3', large ? 'p-4 sm:p-6' : 'p-3')}>
                <div className="min-w-0">
                    <p className={cx('font-semibold text-white/85', large ? 'text-sm sm:text-base' : 'text-xs')}>{talk.speaker}</p>
                    {large ? <p className="mt-1 line-clamp-2 text-lg font-bold leading-snug max-sm:hidden sm:text-2xl">{talk.title}</p> : null}
                </div>
                <span className="shrink-0 rounded-md bg-black/70 px-2 py-0.5 text-xs font-semibold tabular-nums">
                    {formatTalkLength(talk.lengthSeconds)}
                </span>
            </div>
        </div>
    );
}

function TalkCard({
    talk,
    watched,
    current,
    onPlay,
}: {
    talk: RecommendedTalk;
    watched: boolean;
    current: boolean;
    onPlay: () => void;
}) {
    return (
        <li>
            <button
                type="button"
                onClick={onPlay}
                aria-label={`Play ${talk.title} by ${talk.speaker}, ${formatTalkLength(talk.lengthSeconds)}${watched ? ', watched' : ''}`}
                aria-current={current || undefined}
                className={cx(
                    'group flex h-full w-full flex-col overflow-hidden rounded-card border bg-surface text-left transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:shadow-float motion-reduce:hover:translate-y-0',
                    current ? 'border-primary ring-2 ring-primary/30' : 'border-border hover:border-primary/50',
                    FOCUS_RING,
                )}
            >
                <div className="relative aspect-video w-full">
                    <Poster talk={talk} />
                    {watched ? (
                        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-success px-2.5 py-1 text-xs font-bold text-white">
                            <Icon name="check" className="text-base" />
                            Watched
                        </span>
                    ) : null}
                </div>
                <div className="flex flex-1 flex-col p-4">
                    <h4 className="line-clamp-2 text-base font-bold leading-snug text-text">{talk.title}</h4>
                    <p className="mt-0.5 text-sm text-muted">{speakerLine(talk)}</p>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-text/85">{talk.why}</p>
                    {current ? (
                        <p className="mt-auto pt-3 text-xs font-semibold text-primary">Now in the player</p>
                    ) : null}
                </div>
            </button>
        </li>
    );
}

/** `playId`: a talk to load into the player at mount (from ?play=). Remount with a key to change it. */
export function RecommendedTalks({ playId = null }: { playId?: string | null } = {}) {
    const toast = useToast();
    const raw = useSetting<unknown>(WATCHED_SETTING_KEY, NO_IDS);
    const watched = useMemo(() => sanitizeWatched(raw ?? NO_IDS), [raw]);
    const watchedSet = useMemo(() => new Set(watched), [watched]);
    const next = nextUnwatched(watched);

    const startId = playId && RECOMMENDED_TALKS.some((t) => t.id === playId) ? playId : null;
    const [selectedId, setSelectedId] = useState<string | null>(startId);
    const [playing, setPlaying] = useState(startId !== null);
    const [theme, setTheme] = useState<TalkThemeId | 'all'>('all');
    const stageRef = useRef<HTMLElement>(null);
    const titleRef = useRef<HTMLHeadingElement>(null);

    const talk = RECOMMENDED_TALKS.find((t) => t.id === (selectedId ?? next?.id)) ?? RECOMMENDED_TALKS[0];
    const isWatched = watchedSet.has(talk.id);
    const embedUrl = buildEmbedUrl({ videoId: talk.videoId }, { autoplay: true });
    const youtubeUrl = watchUrl(talk.videoId);
    const shown = theme === 'all' ? RECOMMENDED_TALKS : RECOMMENDED_TALKS.filter((t) => t.theme === theme);
    const percent = (watched.length / RECOMMENDED_TALKS.length) * 100;

    // Asked to play a talk on arrival: bring the player into view once.
    useEffect(() => {
        if (!startId) return;
        stageRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
        titleRef.current?.focus({ preventScroll: true });
    }, [startId]);

    const play = (id: string) => {
        setSelectedId(id);
        setPlaying(true);
        stageRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
        titleRef.current?.focus({ preventScroll: true });
    };

    const toggleWatched = () => {
        // Pin the selection so marking a talk as watched does not swap the player to the next one.
        setSelectedId(talk.id);
        saveWatched(talk.id, !isWatched).catch(() => {
            toast.show('Could not save that. Your browser storage may be full or blocked.', 'danger');
        });
    };

    return (
        <section aria-labelledby="talks-heading" className="space-y-6">
            {/* Pitch */}
            <div className="relative overflow-hidden rounded-card border border-border bg-surface p-5 sm:p-8">
                <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-primary/15 blur-3xl" />
                <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-20 size-72 rounded-full bg-success/10 blur-3xl" />

                <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-center">
                    <div>
                        <p className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-sm font-semibold text-text">
                            <Icon name="auto_awesome" className="text-lg" />
                            Beyond the syllabus
                        </p>
                        <h2 id="talks-heading" className="mt-3 text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
                            Skills that outlast the exam
                        </h2>
                        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
                            Marks get you shortlisted. The interview, the group discussion and every year of the job after it also ask how
                            you speak, how you carry yourself and how you work with people. Your preparation may take a year or two; these
                            skills can keep paying back for decades.
                        </p>
                        <ul className="mt-5 grid gap-3 sm:grid-cols-3">
                            {PILLARS.map((p) => (
                                <li key={p.title} className="rounded-control border border-border bg-surface-2/60 p-3">
                                    <Icon name={p.icon} className="text-2xl text-primary" />
                                    <p className="mt-1 font-semibold text-text">{p.title}</p>
                                    <p className="text-sm text-muted">{p.text}</p>
                                </li>
                            ))}
                        </ul>
                        <p className="mt-4 text-sm text-muted">
                            Not sure what you want beyond the exam?{' '}
                            <Link
                                href="/study-techniques?tip=hundred-wants"
                                className={cx('rounded-sm font-semibold text-primary hover:underline', FOCUS_RING)}
                            >
                                Try the 100 wants exercise
                            </Link>
                            , a 30 minute journaling session.
                        </p>
                    </div>

                    <div className="rounded-card border border-border bg-surface p-5 shadow-sm">
                        <p className="text-sm font-semibold text-muted">Your progress</p>
                        <p className="mt-1 text-2xl font-bold text-text">
                            {watched.length} of {RECOMMENDED_TALKS.length} watched
                        </p>
                        <ProgressBar value={percent} label="Recommended talks watched" className="mt-3" />
                        <p className="mt-3 text-sm text-muted">
                            {RECOMMENDED_TALKS.length} talks, {SHORTEST_MIN} to {LONGEST_MIN} minutes each.
                        </p>
                        <p className="mt-3 flex items-start gap-2 rounded-control bg-surface-2 p-3 text-sm text-text">
                            <Icon name="self_improvement" className="mt-0.5 text-lg text-primary" />
                            No order and no schedule. Pick any talk whenever you feel like it: on a break, after a long day, or the
                            week before an interview.
                        </p>
                        {next ? (
                            <Button icon="play_arrow" className="mt-4 w-full" onClick={() => play(next.id)}>
                                Watch one now ({formatTalkLength(next.lengthSeconds)})
                            </Button>
                        ) : (
                            <p className="mt-4 text-sm font-semibold text-success">
                                All watched. Rewatch a favourite the week before an interview.
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* Player */}
            <section ref={stageRef} aria-labelledby="stage-title" className="scroll-mt-20">
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
                    <div className="relative aspect-video overflow-hidden rounded-card bg-black shadow-float">
                        {playing && embedUrl ? (
                            <YouTubeFrame key={talk.id} src={embedUrl} title={`${talk.title}, ${talk.speaker} (YouTube video)`} />
                        ) : (
                            <button
                                type="button"
                                onClick={() => setPlaying(true)}
                                aria-label={`Play ${talk.title} by ${talk.speaker}, ${formatTalkLength(talk.lengthSeconds)}`}
                                className={cx('group absolute inset-0 rounded-card', FOCUS_RING)}
                            >
                                <Poster talk={talk} large />
                            </button>
                        )}
                    </div>

                    <div className="flex flex-col rounded-card border border-border bg-surface p-5">
                        <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-primary">
                            <Icon name={themeOf(talk.theme).icon} className="text-base" />
                            {themeOf(talk.theme).label}
                        </p>
                        <h3 id="stage-title" ref={titleRef} tabIndex={-1} className="mt-2 text-2xl font-bold leading-tight text-text outline-none">
                            {talk.title}
                        </h3>
                        <p className="mt-1 text-sm text-muted">
                            {speakerLine(talk)} · {formatTalkLength(talk.lengthSeconds)}
                        </p>
                        <p className="mt-3 leading-relaxed text-text">{talk.why}</p>
                        {talk.note ? (
                            <p className="mt-3 flex items-start gap-2 rounded-control border border-warning/40 bg-warning/10 p-3 text-sm text-text">
                                <Icon name="info" className="mt-0.5 text-lg text-warning" />
                                {talk.note}
                            </p>
                        ) : null}

                        <div className="mt-5 flex flex-wrap gap-2">
                            {!playing ? (
                                <Button icon="play_arrow" onClick={() => setPlaying(true)}>
                                    Play
                                </Button>
                            ) : null}
                            <Button
                                variant={isWatched ? 'primary' : 'secondary'}
                                icon={isWatched ? 'check_circle' : 'task_alt'}
                                aria-pressed={isWatched}
                                disabled={raw === undefined}
                                onClick={toggleWatched}
                            >
                                {isWatched ? 'Watched' : 'Mark as watched'}
                            </Button>
                        </div>

                        <div className="mt-auto flex flex-wrap gap-x-4 pt-4">
                            {youtubeUrl ? (
                                <a
                                    href={youtubeUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={cx('inline-flex min-h-11 items-center gap-1 rounded-control text-sm font-semibold text-primary hover:underline', FOCUS_RING)}
                                >
                                    Watch on YouTube
                                    <Icon name="open_in_new" className="text-base" />
                                </a>
                            ) : null}
                            {talk.moreFrom ? (
                                <a
                                    href={talk.moreFrom.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={cx('inline-flex min-h-11 items-center gap-1 rounded-control text-sm font-semibold text-primary hover:underline', FOCUS_RING)}
                                >
                                    {talk.moreFrom.label}
                                    <Icon name="open_in_new" className="text-base" />
                                </a>
                            ) : null}
                        </div>
                    </div>
                </div>
            </section>

            {/* All talks */}
            <div>
                <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                    <h3 className="text-xl font-bold text-text">All recommended talks</h3>
                    <p className="text-sm text-muted">Tap any talk to play it above.</p>
                </div>
                <div role="group" aria-label="Filter by theme" className="mb-4 flex flex-wrap gap-x-2">
                    <Chip selected={theme === 'all'} onClick={() => setTheme('all')}>
                        All
                    </Chip>
                    {TALK_THEMES.map((t) => (
                        <Chip key={t.id} icon={t.icon} selected={theme === t.id} onClick={() => setTheme(t.id)}>
                            {t.label}
                        </Chip>
                    ))}
                </div>
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {shown.map((t) => (
                        <TalkCard
                            key={t.id}
                            talk={t}
                            watched={watchedSet.has(t.id)}
                            current={t.id === talk.id}
                            onPlay={() => play(t.id)}
                        />
                    ))}
                </ul>
                <p className="mt-4 flex items-start gap-2 text-sm text-muted">
                    <Icon name="shield" className="mt-0.5 text-lg" />
                    Thumbnails are served by this app. Your browser connects to YouTube only when you press play, and the player
                    runs in YouTube&apos;s privacy-enhanced mode.
                </p>
            </div>
        </section>
    );
}
