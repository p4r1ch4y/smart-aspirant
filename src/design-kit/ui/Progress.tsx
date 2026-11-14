import type { ReactNode } from 'react';
import { cx } from './cx';

const clamp = (v: number) => (Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 0);

export function ProgressBar({ value, label, className }: { value: number; label: string; className?: string }) {
    const v = clamp(value);
    return (
        <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(v)}
            className={cx('h-2 w-full overflow-hidden rounded-full bg-surface-2', className)}
        >
            <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${v}%` }} />
        </div>
    );
}

export function ProgressRing({
    value,
    label,
    size = 96,
    stroke = 8,
    children,
    className,
}: {
    value: number;
    label: string;
    size?: number;
    stroke?: number;
    /** Centered content, for example the percentage. */
    children?: ReactNode;
    className?: string;
}) {
    const v = clamp(value);
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    return (
        <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(v)}
            className={cx('relative inline-flex items-center justify-center', className)}
            style={{ width: size, height: size }}
        >
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="-rotate-90">
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-surface-2" />
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={c}
                    strokeDashoffset={c * (1 - v / 100)}
                    className="stroke-primary transition-[stroke-dashoffset]"
                />
            </svg>
            {children ? (
                <span className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums text-text">
                    {children}
                </span>
            ) : null}
        </div>
    );
}
