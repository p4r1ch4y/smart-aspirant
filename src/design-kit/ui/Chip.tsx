import type { ComponentProps } from 'react';
import { FOCUS_RING, cx } from './cx';
import { Icon } from './Icon';

export type ChipProps = Omit<ComponentProps<'button'>, 'children'> & {
    children: React.ReactNode;
    /** When defined the chip is a toggle and exposes aria-pressed. */
    selected?: boolean;
    icon?: string;
};

export function Chip({ selected, icon, className, children, ...rest }: ChipProps) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            {...rest}
            className={cx(
                'group inline-flex min-h-11 items-center rounded-full disabled:pointer-events-none disabled:opacity-50',
                FOCUS_RING,
                className,
            )}
        >
            <span
                className={cx(
                    'inline-flex min-h-9 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors',
                    selected
                        ? 'border-primary bg-primary/15 font-semibold text-text'
                        : 'border-border bg-surface text-text group-hover:bg-surface-2',
                )}
            >
                {icon ? <Icon name={icon} className="text-xl" /> : null}
                {children}
            </span>
        </button>
    );
}
