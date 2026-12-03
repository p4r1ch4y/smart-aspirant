'use client';

import Link from 'next/link';
import { Card, Icon, ProgressBar, cx } from '@/design-kit/ui';
import {
    DATES_CAVEAT,
    NO_DATE_TEXT,
    dateKindLabel,
    daysBadge,
    describeTimeline,
    formatLongDate,
    formatShortDate,
    type TimelineBar,
    type TimelineModel,
    type TimelineStage,
} from '@/domain/exam/timeline';

const ROW_HEIGHT = 46;

const STATE_ICON: Record<TimelineStage['state'], string> = {
    upcoming: 'schedule',
    today: 'today',
    passed: 'history',
    undated: 'event_busy',
};

/** Dates view: a proportional bar (wide screens) and a list in date order. Only dates found in the data are shown. */
export function TimelineView({ timeline, examName }: { timeline: TimelineModel; examName: string }) {
    const { stages, bar } = timeline;

    return (
        <section aria-label={`Timeline for ${examName}`} className="space-y-4">
            <Card>
                <p className="flex items-start gap-2 text-sm leading-6 text-text">
                    <Icon name="info" className="mt-0.5 text-xl text-primary" />
                    <span>{DATES_CAVEAT}</span>
                </p>
                {bar ? <TimeBar bar={bar} label={describeTimeline(timeline)} /> : null}
                {!bar && stages.length > 0 ? (
                    <p className="mt-2 text-sm text-muted">
                        {stages.some(s => s.date)
                            ? 'Every stage date is in the past, so there is nothing to plot.'
                            : 'No date is on record for this exam yet.'}{' '}
                        <Link
                            href="/exams"
                            className="inline-flex min-h-11 items-center rounded-control font-semibold text-primary underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                            Set your own date in Exams
                        </Link>
                    </p>
                ) : null}
                {timeline.hasOfficialDates && (timeline.notes || timeline.source) ? (
                    <div className="mt-3 border-t border-border pt-3 text-sm">
                        {timeline.notes ? (
                            <p className="text-muted">
                                {timeline.cycleYear ? `${timeline.cycleYear} cycle: ` : ''}
                                {timeline.notes}
                            </p>
                        ) : null}
                        {timeline.source ? (
                            <a
                                href={timeline.source.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-11 items-center gap-1.5 rounded-control font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                                <span className="break-words underline underline-offset-2">Source: {timeline.source.title}</span>
                                <Icon name="open_in_new" className="text-lg" />
                                <span className="sr-only">(opens in a new tab)</span>
                            </a>
                        ) : null}
                    </div>
                ) : null}
            </Card>

            {stages.length === 0 ? (
                <Card>
                    <p className="text-base text-muted">This exam has no stages listed yet.</p>
                </Card>
            ) : (
                <ol className="space-y-3">
                    {stages.map((stage, i) => (
                        <TimelineItem key={stage.stageId} stage={stage} last={i === stages.length - 1} />
                    ))}
                </ol>
            )}
        </section>
    );
}

function TimeBar({ bar, label }: { bar: TimelineBar; label: string }) {
    const height = bar.rows * ROW_HEIGHT + ROW_HEIGHT;
    return (
        <div role="img" aria-label={label} className="relative mx-4 mt-4 hidden sm:block" style={{ height }}>
            <div className="absolute inset-x-0 bottom-9 h-2 rounded-full border border-border bg-surface-2" />
            <span
                aria-hidden="true"
                className="absolute bottom-[1.875rem] size-4 -translate-x-1/2 rounded-full border-2 border-primary bg-primary"
                style={{ left: 0 }}
            />
            {bar.marks.map(m => {
                const align = m.offsetPct < 14 ? 'start' : m.offsetPct > 86 ? 'end' : 'center';
                return (
                    <div key={m.stageId} aria-hidden="true">
                        <span
                            className="absolute bottom-[1.875rem] size-4 -translate-x-1/2 rounded-full border-2 border-primary bg-surface"
                            style={{ left: `${m.offsetPct}%` }}
                        />
                        <span
                            className="absolute w-px bg-border"
                            style={{ left: `${m.offsetPct}%`, bottom: 44, height: 8 + m.row * ROW_HEIGHT }}
                        />
                        <span
                            className={cx(
                                'absolute block whitespace-nowrap',
                                align === 'start' && 'text-left',
                                align === 'end' && '-translate-x-full text-right',
                                align === 'center' && '-translate-x-1/2 text-center',
                            )}
                            style={{ left: `${m.offsetPct}%`, bottom: 52 + m.row * ROW_HEIGHT }}
                        >
                            <span className="block text-sm font-semibold leading-5 text-text">{m.label}</span>
                            <span className="block text-xs leading-4 text-muted">{formatShortDate(m.date)}</span>
                        </span>
                    </div>
                );
            })}
            <span aria-hidden="true" className="absolute bottom-0 left-0 text-xs text-muted">
                Today, {formatShortDate(bar.startKey)}
            </span>
            <span aria-hidden="true" className="absolute bottom-0 right-0 text-xs text-muted">
                {bar.totalDays} {bar.totalDays === 1 ? 'day' : 'days'} to the last date
            </span>
        </div>
    );
}

function TimelineItem({ stage, last }: { stage: TimelineStage; last: boolean }) {
    const passed = stage.state === 'passed';
    const kind = dateKindLabel(stage);
    const markerClass = stage.isNext
        ? 'border-primary bg-surface text-primary'
        : passed || stage.state === 'undated'
          ? 'border-border bg-surface-2 text-muted'
          : 'border-border bg-surface text-text';

    return (
        <li className="relative pl-12">
            {last ? null : <span aria-hidden="true" className="absolute -bottom-6 left-[1.0625rem] top-12 w-0.5 bg-border" />}
            <span
                aria-hidden="true"
                className={cx('absolute left-0 top-3 flex size-9 items-center justify-center rounded-full border-2', markerClass)}
            >
                <Icon name={STATE_ICON[stage.state]} className="text-xl" />
            </span>
            <Card className={cx(passed && 'bg-surface-2')}>
                <div className="flex flex-wrap items-center gap-2">
                    <h3
                        className={cx(
                            'basis-full text-lg font-bold leading-6 sm:min-w-0 sm:flex-1 sm:basis-0',
                            passed ? 'text-muted' : 'text-text',
                        )}
                    >
                        {stage.name}
                    </h3>
                    {stage.isNext ? (
                        <span className="inline-flex min-h-7 items-center gap-1 rounded-full border border-primary px-2.5 text-sm font-semibold text-primary">
                            <Icon name="flag" className="text-base" />
                            Next
                        </span>
                    ) : null}
                    {stage.daysLeft !== null ? (
                        <span className="inline-flex min-h-7 items-center gap-1 rounded-full border border-border bg-surface px-2.5 text-sm font-semibold text-text">
                            <Icon name={STATE_ICON[stage.state]} className="text-base" />
                            {daysBadge(stage.daysLeft)}
                        </span>
                    ) : null}
                </div>

                {stage.date ? (
                    <>
                        <p className={cx('mt-1 text-base font-semibold', passed ? 'text-muted' : 'text-text')}>
                            {formatLongDate(stage.date)}
                        </p>
                        {kind ? <p className="text-sm text-muted">{kind}</p> : null}
                    </>
                ) : (
                    <p className="mt-1 inline-flex items-center gap-1.5 text-base text-muted">
                        <Icon name="event_busy" className="text-xl" />
                        {NO_DATE_TEXT}
                    </p>
                )}
                {stage.officialDate ? (
                    <p className="text-sm text-muted">Official notice date: {formatLongDate(stage.officialDate)}</p>
                ) : null}

                <div className="mt-3">
                    {stage.total > 0 ? (
                        <>
                            <ProgressBar value={stage.percent} label={`${stage.name} topics done`} />
                            <p className="mt-1 text-sm text-muted">
                                {stage.done} of {stage.total} {stage.total === 1 ? 'topic' : 'topics'} done
                                {stage.inProgress > 0 ? `, ${stage.inProgress} in progress` : ''}
                            </p>
                        </>
                    ) : (
                        <p className="text-sm text-muted">No topics are listed for this stage.</p>
                    )}
                    {stage.topicsPerWeek !== null ? (
                        <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-text">
                            <Icon name="speed" className="text-xl text-primary" />
                            About {stage.topicsPerWeek} {stage.topicsPerWeek === 1 ? 'topic' : 'topics'} a week to finish before this
                            date
                        </p>
                    ) : null}
                </div>
            </Card>
        </li>
    );
}
