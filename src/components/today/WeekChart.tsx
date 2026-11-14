import { Card, CardHeader, cx } from '@/design-kit/ui';
import { barPercent, type DayMinutes } from './helpers';
import { Skeleton } from './Skeleton';

export function WeekChart({ days }: { days: DayMinutes[] | null }) {
    const max = days ? Math.max(0, ...days.map(d => d.minutes)) : 0;
    return (
        <Card>
            <CardHeader title="Last 7 days" />
            {!days ? (
                <Skeleton className="h-32" />
            ) : (
                <ul className="flex h-32 items-stretch gap-2">
                    {days.map(d => {
                        const pct = barPercent(d.minutes, max);
                        return (
                            <li
                                key={d.key}
                                aria-label={`${d.label}: ${d.minutes} ${d.minutes === 1 ? 'minute' : 'minutes'}`}
                                className="flex min-w-0 flex-1 flex-col items-center gap-1"
                            >
                                <div className="flex w-full flex-1 items-end rounded-control bg-surface-2">
                                    {pct > 0 ? (
                                        <div
                                            className={cx('w-full rounded-control', d.isToday ? 'bg-primary' : 'bg-primary/50')}
                                            style={{ height: `${pct}%` }}
                                        />
                                    ) : null}
                                </div>
                                <span aria-hidden="true" className={cx('text-xs tabular-nums', d.isToday ? 'font-bold text-text' : 'text-muted')}>
                                    {d.label.slice(0, 3)}
                                </span>
                            </li>
                        );
                    })}
                </ul>
            )}
        </Card>
    );
}
