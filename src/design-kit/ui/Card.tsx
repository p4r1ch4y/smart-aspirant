import type { ComponentProps, ReactNode } from 'react';
import { cx } from './cx';

export function Card({ className, ...rest }: ComponentProps<'div'>) {
    return <div {...rest} className={cx('rounded-card border border-border bg-surface p-4 sm:p-5', className)} />;
}

export function CardHeader({ title, action, className }: { title: ReactNode; action?: ReactNode; className?: string }) {
    return (
        <div className={cx('mb-3 flex min-h-11 items-center justify-between gap-3', className)}>
            <h3 className="text-xl font-bold leading-7 text-text">{title}</h3>
            {action ? <div className="shrink-0">{action}</div> : null}
        </div>
    );
}
