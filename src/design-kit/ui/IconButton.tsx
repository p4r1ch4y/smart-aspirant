import type { ComponentProps } from 'react';
import { FOCUS_RING, cx } from './cx';
import { Icon } from './Icon';

export type IconButtonProps = Omit<ComponentProps<'button'>, 'children' | 'aria-label'> & {
    /** Material Symbols name. */
    icon: string;
    'aria-label': string;
    variant?: 'ghost' | 'secondary';
};

export function IconButton({ icon, variant = 'ghost', className, ...rest }: IconButtonProps) {
    return (
        <button
            type="button"
            {...rest}
            className={cx(
                'inline-flex size-11 shrink-0 items-center justify-center rounded-control text-text transition-colors',
                'disabled:pointer-events-none disabled:opacity-50',
                variant === 'secondary' ? 'border border-border bg-surface hover:bg-surface-2' : 'hover:bg-surface-2',
                FOCUS_RING,
                className,
            )}
        >
            <Icon name={icon} className="text-2xl" />
        </button>
    );
}
