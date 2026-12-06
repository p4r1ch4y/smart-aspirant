'use client';

import type { A2uiAction } from '@/a2ui';
import type { PageAction } from '@/a2ui/surfaces/pageAction';
import { Button, Card } from '@/design-kit/ui';

/** Native card with the same action, used while the renderer loads or if the surface fails. */
export function PageActionFallback({ action, onAction }: { action: PageAction; onAction?: (a: A2uiAction) => void }) {
    return (
        <Card>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">{action.eyebrow}</p>
            <p className="text-lg font-bold text-text">{action.title}</p>
            {action.subtitle ? <p className="text-sm text-muted">{action.subtitle}</p> : null}
            <Button
                size="lg"
                icon="play_arrow"
                className="mt-3"
                disabled={!onAction}
                onClick={() => onAction?.({ name: action.action.name, context: action.action.context, surfaceId: 'fallback', sourceComponentId: 'fallback' })}
            >
                {action.button}
            </Button>
        </Card>
    );
}
