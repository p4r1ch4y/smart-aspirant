import { cx } from '@/design-kit/ui';

/** Read-only 1 to 5 confidence shown as dots. Renders nothing when unset. */
export function ConfidenceDots({ value, className }: { value: number | null | undefined; className?: string }) {
    if (!value) return null;
    return (
        <span role="img" aria-label={`Confidence ${value} of 5`} className={cx('inline-flex items-center gap-1', className)}>
            {[1, 2, 3, 4, 5].map(n => (
                <span key={n} aria-hidden="true" className={cx('size-2 rounded-full', n <= value ? 'bg-primary' : 'bg-border')} />
            ))}
        </span>
    );
}
