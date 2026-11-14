import type { ReactNode } from 'react';
import Link from 'next/link';
import { FOCUS_RING, cx } from './cx';
import { Icon } from './Icon';

export interface ListRowProps {
    title: ReactNode;
    subtitle?: ReactNode;
    /** Material Symbols name for the leading icon. */
    icon?: string;
    /** Replaces the default chevron. */
    trailing?: ReactNode;
    href?: string;
    onClick?: () => void;
    disabled?: boolean;
    className?: string;
}

export function ListRow({ title, subtitle, icon, trailing, href, onClick, disabled, className }: ListRowProps) {
    const cls = cx(
        'flex min-h-14 w-full items-center gap-3 rounded-control px-3 py-2 text-left transition-colors hover:bg-surface-2',
        'disabled:pointer-events-none disabled:opacity-50',
        FOCUS_RING,
        className,
    );
    const body = (
        <>
            {icon ? (
                <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-surface-2 text-primary">
                    <Icon name={icon} className="text-xl" />
                </span>
            ) : null}
            <span className="min-w-0 flex-1">
                <span className="block truncate text-base font-medium text-text">{title}</span>
                {subtitle ? <span className="block truncate text-sm text-muted">{subtitle}</span> : null}
            </span>
            {trailing ?? <Icon name="chevron_right" className="text-xl text-muted" />}
        </>
    );
    if (href) {
        return (
            <Link href={href} className={cls}>
                {body}
            </Link>
        );
    }
    return (
        <button type="button" onClick={onClick} disabled={disabled} className={cls}>
            {body}
        </button>
    );
}
