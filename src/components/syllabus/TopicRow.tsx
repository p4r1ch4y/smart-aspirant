'use client';

import { useState } from 'react';
import { ConfidenceDots, STATUS_META } from '@/components/handoff';
import { FOCUS_RING, Icon, cx, useToast } from '@/design-kit/ui';
import { setTopicStatus } from '@/db';
import type { TopicProgress } from '@/db/types';
import { isReviewDue } from '@/domain/exam/revision';
import type { Topic } from '@/domain/exam/schema';
import { toLocalDateKey } from '@/utils/date';

export interface TopicRowProps {
    examId: string;
    topic: Topic;
    progress: TopicProgress | undefined;
    /** Short names of other targets that share this topic; shown when non-empty. */
    sharedWith: string[];
    onOpen: () => void;
}

export function TopicRow({ examId, topic, progress, sharedWith, onOpen }: TopicRowProps) {
    const toast = useToast();
    const [expanded, setExpanded] = useState(false);
    const status = progress?.status ?? 'not-started';
    const meta = STATUS_META[status];
    const reviewDue = isReviewDue(progress, toLocalDateKey());
    const subtopicText = topic.subtopics.join('; ');
    const canExpand = subtopicText.length > 70;

    const cycle = () => {
        setTopicStatus(examId, topic.id, meta.next).catch(e =>
            toast.show(e instanceof Error ? e.message : 'Could not save progress.', 'danger'),
        );
    };

    return (
        <div className="flex min-h-14 w-full items-stretch gap-2 rounded-control px-1 hover:bg-surface-2">
            <button
                type="button"
                onClick={cycle}
                aria-label={`${topic.name}: ${meta.label}. Tap to mark ${STATUS_META[meta.next].label.toLowerCase()}.`}
                className={cx('flex size-11 shrink-0 items-center justify-center self-center rounded-full', FOCUS_RING, meta.color)}
            >
                <Icon name={meta.icon} className="text-3xl" />
            </button>
            <button
                type="button"
                onClick={onOpen}
                className={cx('min-w-0 flex-1 rounded-control py-2 text-left', FOCUS_RING)}
            >
                <span className="block text-base font-medium text-text">{topic.name}</span>
                {subtopicText ? (
                    <span className={cx('block text-sm text-muted', expanded ? '' : 'truncate')}>{subtopicText}</span>
                ) : null}
                {progress?.confidence || sharedWith.length > 0 || reviewDue ? (
                    <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                        <ConfidenceDots value={progress?.confidence} />
                        {reviewDue ? (
                            <span className="rounded-full bg-warning/15 px-2 py-0.5 font-semibold text-warning">
                                Review due
                            </span>
                        ) : null}
                        {sharedWith.length > 0 ? <span>Also in {sharedWith.join(', ')}</span> : null}
                    </span>
                ) : null}
            </button>
            {canExpand ? (
                <button
                    type="button"
                    onClick={() => setExpanded(v => !v)}
                    aria-expanded={expanded}
                    aria-label={expanded ? `Collapse subtopics of ${topic.name}` : `Show all subtopics of ${topic.name}`}
                    className={cx('flex size-11 shrink-0 items-center justify-center self-center rounded-control text-muted', FOCUS_RING)}
                >
                    <Icon name={expanded ? 'expand_less' : 'expand_more'} className="text-2xl" />
                </button>
            ) : null}
        </div>
    );
}
