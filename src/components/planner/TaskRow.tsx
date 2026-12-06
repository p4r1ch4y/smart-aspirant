'use client';
import type { TodayCard } from '@/domain/planner/today';
import { Icon, IconButton, cx, FOCUS_RING } from '@/design-kit/ui';

const KIND_LABEL: Record<TodayCard['kind'], string | null> = { review: 'Review due', new: 'New topic', task: null };

/** One Today card: a 44 px check button, the text, and a menu button. Locked cards cannot be checked. */
export function TaskRow({
    card, waitingFor, onDone, onMenu,
}: {
    card: TodayCard;
    /** Titles of unfinished tasks this one waits for. */
    waitingFor?: string[];
    onDone: (card: TodayCard) => void;
    onMenu: (card: TodayCard) => void;
}) {
    const label = KIND_LABEL[card.kind];
    const sub = [card.subject, `${card.minutes} min`].filter(Boolean).join(' - ');
    return (
        <li className="flex min-h-14 items-center gap-1 py-1">
            <button
                type="button"
                disabled={card.locked}
                onClick={() => onDone(card)}
                aria-label={card.locked ? `${card.title} is waiting` : `Mark done: ${card.title}`}
                className={cx(
                    'inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors',
                    'hover:bg-surface-2 hover:text-success disabled:pointer-events-none disabled:opacity-50',
                    FOCUS_RING,
                )}
            >
                <Icon name={card.locked ? 'lock' : 'radio_button_unchecked'} className="text-3xl" />
            </button>
            <div className="min-w-0 flex-1 px-1">
                <p className="truncate text-base font-medium text-text">{card.title}</p>
                <p className="truncate text-sm text-muted">{sub}</p>
                {label ? <p className="text-xs font-semibold text-primary">{label}{card.overdueDays ? ` (${card.overdueDays}d)` : ''}</p> : null}
                {card.locked && waitingFor?.length ? (
                    <p className="truncate text-xs font-semibold text-warning">Waiting for {waitingFor.join(', ')}</p>
                ) : null}
            </div>
            <IconButton icon="more_vert" aria-label={`More actions for ${card.title}`} onClick={() => onMenu(card)} />
        </li>
    );
}
