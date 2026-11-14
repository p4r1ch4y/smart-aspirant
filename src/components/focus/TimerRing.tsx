import { cx } from '@/design-kit/ui';

export interface TimerRingProps {
    clock: string;
    /** 0..1 portion of the ring that stays filled. */
    fraction: number;
    caption: string;
    className?: string;
}

/** Big circular timer face. The ring does not animate between ticks, so reduced motion is respected. */
export function TimerRing({ clock, fraction, caption, className }: TimerRingProps) {
    const size = 260;
    const stroke = 14;
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const f = Math.min(1, Math.max(0, fraction));
    return (
        <div className={cx('relative mx-auto aspect-square w-full max-w-72', className)}>
            <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="size-full -rotate-90">
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-surface-2" />
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={c}
                    strokeDashoffset={c * (1 - f)}
                    className="stroke-primary"
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span role="timer" aria-label={`${caption}: ${clock}`} className="text-5xl font-extrabold tabular-nums text-text sm:text-6xl">
                    {clock}
                </span>
                <span className="mt-1 text-sm text-muted">{caption}</span>
            </div>
        </div>
    );
}
