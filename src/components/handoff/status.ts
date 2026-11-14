import type { TopicStatus } from '@/db/types';

export interface StatusMeta {
    label: string;
    icon: string;
    /** Tailwind text colour token class. */
    color: string;
    next: TopicStatus;
}

export const STATUS_ORDER: readonly TopicStatus[] = ['not-started', 'in-progress', 'done'];

export const STATUS_META: Record<TopicStatus, StatusMeta> = {
    'not-started': { label: 'Not started', icon: 'radio_button_unchecked', color: 'text-muted', next: 'in-progress' },
    'in-progress': { label: 'In progress', icon: 'timelapse', color: 'text-warning', next: 'done' },
    done: { label: 'Done', icon: 'check_circle', color: 'text-success', next: 'not-started' },
};
