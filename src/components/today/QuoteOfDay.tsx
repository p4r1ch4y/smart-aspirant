'use client';

import { useState } from 'react';
import { Card, Icon } from '@/design-kit/ui';
import { QUOTES } from '@/services/quotes';
import { pickByDay } from './helpers';

export function QuoteOfDay({ now }: { now: Date }) {
    const [open, setOpen] = useState(false);
    const quote = pickByDay(QUOTES, now);
    if (!quote) return null;
    return (
        <Card>
            <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen(o => !o)}
                className="flex min-h-11 w-full items-center justify-between gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:pointer-events-none"
            >
                <h3 className="text-xl font-bold leading-7 text-text">Daily wisdom</h3>
                <Icon name={open ? 'expand_less' : 'expand_more'} className="text-xl text-muted sm:hidden" />
            </button>
            <figure className={open ? 'mt-2 block' : 'mt-2 hidden sm:block'}>
                <blockquote className="text-base text-text">&ldquo;{quote.text}&rdquo;</blockquote>
                <figcaption className="mt-1 text-sm text-muted">{quote.author}</figcaption>
            </figure>
        </Card>
    );
}
