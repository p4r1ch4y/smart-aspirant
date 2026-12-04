'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cx } from './cx';
import { IconButton } from './IconButton';

export interface SheetProps {
    open: boolean;
    onClose: () => void;
    title: string;
    children: ReactNode;
    className?: string;
}

// Shared across all sheets: the page unlocks only when the last open sheet closes, in any order.
let openCount = 0;
let savedOverflow = '';

function lockScroll() {
    if (openCount++ === 0) {
        savedOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
    }
}

function unlockScroll() {
    if (openCount > 0 && --openCount === 0) document.body.style.overflow = savedOverflow;
}

/**
 * Native <dialog> opened with showModal(): the browser provides the focus trap, Esc handling and
 * inert background. Bottom sheet under 640 px, centered dialog from 640 px.
 */
export function Sheet({ open, onClose, title, children, className }: SheetProps) {
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useEffect(() => {
        const el = ref.current;
        if (!open || !el) return;
        if (!el.open) el.showModal();
        lockScroll();
        return () => {
            unlockScroll();
            if (el.open) el.close();
        };
    }, [open]);

    if (!open) return null;

    return (
        <dialog
            ref={ref}
            aria-labelledby={titleId}
            onCancel={(e) => {
                e.preventDefault();
                onClose();
            }}
            onClick={(e) => {
                // The panel fills the dialog, so a click on the dialog itself is a backdrop click.
                if (e.target === e.currentTarget) onClose();
            }}
            className={cx(
                // overflow-clip, not hidden: a hidden box can still be scrolled by focus() while the panel animates in.
                'fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none overflow-clip bg-transparent p-0 text-text',
                'backdrop:bg-black/50',
                'sm:inset-0 sm:m-auto sm:h-fit sm:max-w-lg',
            )}
        >
            <div
                className={cx(
                    'flex max-h-[85dvh] flex-col rounded-t-sheet border border-border bg-surface shadow-float',
                    'pb-[env(safe-area-inset-bottom)] animate-sheet-up',
                    'sm:max-h-[85dvh] sm:rounded-sheet sm:pb-0 sm:animate-sheet-pop',
                    className,
                )}
            >
                <div className="flex items-center justify-between gap-3 border-b border-border py-2 pl-4 pr-2 sm:pl-5">
                    <h2 id={titleId} className="text-xl font-bold leading-7">
                        {title}
                    </h2>
                    <IconButton icon="close" aria-label="Close" onClick={onClose} />
                </div>
                <div className="overflow-y-auto overscroll-contain p-4 sm:p-5">{children}</div>
            </div>
        </dialog>
    );
}
