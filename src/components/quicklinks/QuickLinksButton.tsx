'use client';

import { useEffect, useState } from 'react';
import { IconButton } from '@/design-kit/ui';
import { QuickLinksSheet } from './QuickLinksSheet';

function inTextField(el: EventTarget | null): boolean {
    if (!(el instanceof HTMLElement)) return false;
    return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}

export function QuickLinksButton() {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.defaultPrevented) return;
            if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setOpen(o => !o);
                return;
            }
            if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !inTextField(e.target)) {
                // Leave the key alone while another dialog (for example a sheet) is open.
                if (document.querySelector('dialog[open]')) return;
                e.preventDefault();
                setOpen(true);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    return (
        <>
            <IconButton
                icon="bookmarks"
                aria-label="Quick links"
                aria-haspopup="dialog"
                title="Quick links (Ctrl+K or /)"
                onClick={() => setOpen(true)}
            />
            <QuickLinksSheet open={open} onClose={() => setOpen(false)} />
        </>
    );
}
