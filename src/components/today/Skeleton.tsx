import { cx } from '@/design-kit/ui';

export function Skeleton({ className }: { className?: string }) {
    return <div aria-hidden="true" className={cx('animate-pulse rounded-control bg-surface-2', className)} />;
}
