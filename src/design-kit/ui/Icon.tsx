import { cx } from './cx';

/** Material Symbols glyph. Decorative by default. */
export function Icon({ name, className }: { name: string; className?: string }) {
    return (
        <span aria-hidden="true" className={cx('material-symbols-outlined shrink-0 leading-none', className)}>
            {name}
        </span>
    );
}
