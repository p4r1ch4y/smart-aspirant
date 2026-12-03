'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { StudyTip } from '@/data/studyTips';
import { Button, Card, FOCUS_RING, Icon, IconButton, cx } from '@/design-kit/ui';
import { CATEGORY_STYLE, TILE_BASE } from './categoryStyle';

interface ContextualTipProps {
    tip: StudyTip;
    variant?: 'compact' | 'full';
    onDismiss?: () => void;
}

export function ContextualTip({ tip, variant = 'compact', onDismiss }: ContextualTipProps) {
    const [isDismissed, setIsDismissed] = useState(false);

    if (isDismissed) return null;

    const handleDismiss = () => {
        setIsDismissed(true);
        onDismiss?.();
    };
    const href = `/study-techniques?tip=${tip.id}`;

    if (variant === 'compact') {
        return (
            <Card>
                <div className="flex items-start gap-3">
                    <span className={cx(TILE_BASE, 'size-10', CATEGORY_STYLE[tip.category].tile)}>
                        <Icon name={CATEGORY_STYLE[tip.category].icon} className="text-2xl" />
                    </span>
                    <div className="min-w-0 flex-1">
                        <h3 className="text-base font-semibold text-text">{tip.title}</h3>
                        <p className="mt-1 line-clamp-2 text-sm text-muted">{tip.summary}</p>
                        <Link
                            href={href}
                            className={cx('mt-2 inline-flex min-h-11 items-center gap-1 rounded-control text-sm font-semibold text-primary hover:underline', FOCUS_RING)}
                        >
                            Learn more
                            <Icon name="arrow_forward" className="text-base" />
                        </Link>
                    </div>
                    <IconButton icon="close" aria-label="Dismiss tip" onClick={handleDismiss} />
                </div>
            </Card>
        );
    }

    return (
        <Card>
            <div className="mb-3 flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                    <span className={cx(TILE_BASE, 'size-12', CATEGORY_STYLE[tip.category].tile)}>
                        <Icon name={CATEGORY_STYLE[tip.category].icon} className="text-2xl" />
                    </span>
                    <div className="min-w-0">
                        <h3 className="text-xl font-bold text-text">{tip.title}</h3>
                        <p className="mt-1 text-sm text-muted">{tip.summary}</p>
                    </div>
                </div>
                <IconButton icon="close" aria-label="Dismiss tip" onClick={handleDismiss} />
            </div>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-muted">
                <span className="rounded-full bg-surface-2 px-3 py-1 font-medium capitalize text-text">{tip.category}</span>
                <span className="capitalize">{tip.difficulty}</span>
                <span>{tip.estimatedTimeToMastery} days to master</span>
            </div>
            <p className="mb-4 text-sm leading-relaxed text-text">{tip.fullContent.slice(0, 300)}...</p>
            <Button href={href} variant="secondary" icon="arrow_forward">
                Read full technique
            </Button>
        </Card>
    );
}

export default ContextualTip;
