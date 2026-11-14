import type { ReactNode } from 'react';
import { cx } from '@/design-kit/ui';

/** 16px text keeps iOS from zooming on focus; 44px tall for touch. */
export const INPUT_CLASS =
    'min-h-11 w-full rounded-control border border-border bg-surface px-3 text-base text-text ' +
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export function Field({ label, hint, error, htmlFor, children }: {
    label: string;
    hint?: string;
    error?: string | null;
    htmlFor: string;
    children: ReactNode;
}) {
    return (
        <div className="space-y-1.5">
            <label htmlFor={htmlFor} className="block text-sm font-semibold text-text">{label}</label>
            {children}
            {hint ? <p className="text-sm text-muted">{hint}</p> : null}
            {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
        </div>
    );
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'primary' | 'success' | 'warning' }) {
    const tones = {
        neutral: 'bg-surface-2 text-muted',
        primary: 'bg-primary/15 text-primary',
        success: 'bg-success/15 text-success',
        warning: 'bg-warning/15 text-warning',
    } as const;
    return (
        <span className={cx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', tones[tone])}>
            {children}
        </span>
    );
}

export function Skeleton({ className }: { className?: string }) {
    return <div aria-hidden="true" className={cx('animate-pulse rounded-control bg-surface-2', className)} />;
}
