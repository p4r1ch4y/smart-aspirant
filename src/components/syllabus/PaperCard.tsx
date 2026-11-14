'use client';

import { useId } from 'react';
import { paperFacts } from '@/components/handoff';
import { Card, FOCUS_RING, Icon, ProgressBar, cx } from '@/design-kit/ui';
import type { TopicProgress } from '@/db/types';
import type { Topic } from '@/domain/exam/schema';
import type { ViewPaper } from './filters';
import { TopicRow } from './TopicRow';

export interface PaperCardProps {
    view: ViewPaper;
    examId: string;
    progress: ReadonlyMap<string, TopicProgress>;
    open: boolean;
    onToggle: () => void;
    /** Short names of other targets sharing a topic (empty when the overlap view is off). */
    sharedNames: (topic: Topic) => string[];
    onOpenTopic: (subjectId: string, topic: Topic) => void;
}

export function PaperCard({ view, examId, progress, open, onToggle, sharedNames, onOpenTopic }: PaperCardProps) {
    const bodyId = useId();
    const { paper, subjects, topicIds } = view;
    const done = topicIds.filter(id => progress.get(id)?.status === 'done').length;
    const percent = topicIds.length === 0 ? 0 : Math.round((done / topicIds.length) * 100);
    const hasTopics = topicIds.length > 0;
    const facts = paperFacts(paper);

    return (
        <Card className="p-0 sm:p-0">
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={open}
                aria-controls={bodyId}
                className={cx('flex min-h-14 w-full items-center gap-3 rounded-card px-4 py-3 text-left sm:px-5', FOCUS_RING)}
            >
                <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                        <span className="text-lg font-bold leading-6 text-text">{paper.name}</span>
                        {paper.qualifying ? (
                            <span className="rounded-full border border-warning px-2 py-0.5 text-xs font-semibold text-warning">
                                Qualifying
                            </span>
                        ) : null}
                    </span>
                    {hasTopics ? (
                        <span className="mt-2 block">
                            <ProgressBar value={percent} label={`${paper.name} progress`} />
                            <span className="mt-1 block text-xs text-muted">
                                {done} of {topicIds.length} topics done
                            </span>
                        </span>
                    ) : null}
                </span>
                <Icon name={open ? 'expand_less' : 'expand_more'} className="text-2xl text-muted" />
            </button>

            {open ? (
                <div id={bodyId} className="space-y-4 border-t border-border px-2 py-4 sm:px-3">
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-2 px-2 text-sm sm:grid-cols-3">
                        {facts
                            .filter(f => f.label !== 'Qualifying only')
                            .map(f => (
                                <div key={f.label}>
                                    <dt className="text-xs text-muted">{f.label}</dt>
                                    <dd className={cx('font-medium', f.value === 'Not stated' ? 'text-muted' : 'text-text')}>
                                        {f.value}
                                    </dd>
                                </div>
                            ))}
                    </dl>

                    {subjects.length === 0 ? (
                        <p className="px-2 text-sm text-muted">The official notice lists no syllabus topics for this paper.</p>
                    ) : null}

                    {subjects.map(({ subject, topics }) => (
                        <section key={subject.id} aria-label={subject.name}>
                            <h4 className="px-2 pb-1 text-sm font-bold uppercase tracking-wide text-muted">{subject.name}</h4>
                            {topics.length === 0 ? (
                                <p className="px-2 pb-1 text-sm text-muted">The official notice lists sections only.</p>
                            ) : (
                                <div className="space-y-1">
                                    {topics.map(topic => (
                                        <TopicRow
                                            key={topic.id}
                                            examId={examId}
                                            topic={topic}
                                            progress={progress.get(topic.id)}
                                            sharedWith={sharedNames(topic)}
                                            onOpen={() => onOpenTopic(subject.id, topic)}
                                        />
                                    ))}
                                </div>
                            )}
                        </section>
                    ))}
                </div>
            ) : null}
        </Card>
    );
}
