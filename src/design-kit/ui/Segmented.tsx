'use client';

import type { KeyboardEvent } from 'react';
import { FOCUS_RING, cx } from './cx';
import { Icon } from './Icon';

export interface SegmentedOption<T extends string> {
    value: T;
    label: string;
    icon?: string;
}

export interface SegmentedProps<T extends string> {
    options: readonly SegmentedOption<T>[];
    value: T;
    onChange: (value: T) => void;
    'aria-label': string;
    className?: string;
}

export function Segmented<T extends string>({ options, value, onChange, className, ...rest }: SegmentedProps<T>) {
    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'];
        if (!keys.includes(e.key)) return;
        e.preventDefault();
        const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
        const idx = options.findIndex((o) => o.value === value);
        const next = options[(idx + step + options.length) % options.length];
        onChange(next.value);
        const radios = e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]');
        radios[options.indexOf(next)]?.focus();
    };

    return (
        <div
            role="radiogroup"
            aria-label={rest['aria-label']}
            onKeyDown={onKeyDown}
            className={cx('inline-flex gap-1 rounded-control border border-border bg-surface-2 p-1', className)}
        >
            {options.map((o) => {
                const checked = o.value === value;
                return (
                    <button
                        key={o.value}
                        type="button"
                        role="radio"
                        aria-checked={checked}
                        tabIndex={checked ? 0 : -1}
                        onClick={() => onChange(o.value)}
                        className={cx(
                            'inline-flex min-h-11 min-w-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition-colors',
                            FOCUS_RING,
                            checked ? 'bg-surface text-primary shadow-sm' : 'text-muted hover:text-text',
                        )}
                    >
                        {o.icon ? <Icon name={o.icon} className="text-xl" /> : null}
                        {o.label}
                    </button>
                );
            })}
        </div>
    );
}
