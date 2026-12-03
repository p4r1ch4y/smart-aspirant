import Link from 'next/link';
import { FOCUS_RING, cx } from '@/design-kit/ui';

/** Always-visible one-line disclaimer at the end of every page. */
export function AppFooter() {
    return (
        <footer className="mt-8 flex flex-wrap items-center gap-x-2 border-t border-border pt-2 text-sm text-muted">
            <p>Independent hobby project. Not affiliated with any government body or exam authority.</p>
            <Link
                href="/disclaimer"
                className={cx('inline-flex min-h-11 items-center rounded-sm font-semibold text-primary underline underline-offset-2', FOCUS_RING)}
            >
                Read the disclaimer
            </Link>
        </footer>
    );
}
