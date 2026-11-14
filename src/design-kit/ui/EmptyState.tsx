import { cx } from './cx';
import { Button } from './Button';
import { Icon } from './Icon';

export interface EmptyStateProps {
    icon: string;
    message: string;
    action?: { label: string; onClick?: () => void; href?: string };
    className?: string;
}

export function EmptyState({ icon, message, action, className }: EmptyStateProps) {
    return (
        <div className={cx('flex flex-col items-center gap-3 px-4 py-10 text-center', className)}>
            <span className="flex size-14 items-center justify-center rounded-full bg-surface-2 text-muted">
                <Icon name={icon} className="text-3xl" />
            </span>
            <p className="max-w-sm text-base text-muted">{message}</p>
            {action ? (
                action.href ? (
                    <Button href={action.href}>{action.label}</Button>
                ) : (
                    <Button onClick={action.onClick}>{action.label}</Button>
                )
            ) : null}
        </div>
    );
}
