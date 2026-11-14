import type { AnchorHTMLAttributes, ComponentProps, ReactNode } from 'react';
import Link from 'next/link';
import { FOCUS_RING, cx } from './cx';
import { Icon } from './Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'lg';

type Common = {
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    /** Material Symbols name shown before the label. */
    icon?: string;
    children?: ReactNode;
};

export type ButtonProps = Common &
    (
        | ({ href?: undefined } & Omit<ComponentProps<'button'>, 'children'>)
        | ({ href: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children' | 'href'>)
    );

export const VARIANT_CLASS: Record<ButtonVariant, string> = {
    primary: 'bg-primary text-on-primary hover:brightness-110',
    secondary: 'border border-border bg-surface text-text hover:bg-surface-2',
    ghost: 'text-text hover:bg-surface-2',
    danger: 'bg-danger text-on-danger hover:brightness-110',
};

const SIZE_CLASS: Record<ButtonSize, string> = {
    md: 'min-h-11 px-4 text-base',
    lg: 'min-h-13 px-6 text-base',
};

export function Button(props: ButtonProps) {
    const { variant = 'primary', size = 'md', loading = false, icon, children, className, ...rest } = props;
    const cls = cx(
        'inline-flex select-none items-center justify-center gap-2 rounded-control font-semibold transition-colors',
        'aria-disabled:pointer-events-none aria-disabled:opacity-50 disabled:pointer-events-none disabled:opacity-50',
        FOCUS_RING,
        VARIANT_CLASS[variant],
        SIZE_CLASS[size],
        className,
    );
    const content = (
        <>
            {loading ? <Icon name="progress_activity" className="animate-spin text-xl" /> : icon ? <Icon name={icon} className="text-xl" /> : null}
            {children}
        </>
    );

    if (typeof (rest as { href?: string }).href === 'string') {
        const linkProps = rest as AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };
        return (
            <Link {...linkProps} className={cls} aria-disabled={loading || undefined} aria-busy={loading || undefined}>
                {content}
            </Link>
        );
    }
    const btnProps = rest as ComponentProps<'button'>;
    return (
        <button
            type="button"
            {...btnProps}
            className={cls}
            disabled={btnProps.disabled || loading}
            aria-busy={loading || undefined}
        >
            {content}
        </button>
    );
}
