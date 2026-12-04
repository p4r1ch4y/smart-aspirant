'use client';

import type { ExamPack, Paper } from '@/domain/exam/schema';
import { Sheet } from '@/design-kit/ui';
import { officialPagesForPack } from '@/data/resources';
import { toLocalDateKey } from '@/utils/date';
import { NOT_STATED, collectSources, formatDateKey, isOfficialSource, upcomingDates } from './helpers';
import { Badge } from './ui';

function Value({ label, value }: { label: string; value: string | null }) {
    return (
        <div>
            <dt className="text-xs text-muted">{label}</dt>
            <dd className={value === null ? 'text-sm italic text-muted' : 'text-sm font-medium text-text'}>
                {value ?? NOT_STATED}
            </dd>
        </div>
    );
}

function PaperRow({ paper }: { paper: Paper }) {
    return (
        <li className="space-y-2 rounded-control border border-border p-3">
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-text">{paper.name}</span>
                {paper.qualifying ? <Badge tone="warning">Qualifying</Badge> : null}
                <Badge>{paper.mode}</Badge>
            </div>
            <dl className="grid grid-cols-3 gap-x-3 gap-y-2">
                <Value label="Marks" value={paper.marks === null ? null : String(paper.marks)} />
                <Value label="Minutes" value={paper.durationMin === null ? null : String(paper.durationMin)} />
                <Value label="Questions" value={paper.questions === null ? null : String(paper.questions)} />
            </dl>
            <dl>
                <Value label="Negative marking" value={paper.negativeMarking} />
            </dl>
        </li>
    );
}

function Details({ pack }: { pack: ExamPack }) {
    const today = toLocalDateKey();
    const upcoming = upcomingDates(pack, today);
    const sources = collectSources(pack);
    const pages = officialPagesForPack(pack);
    return (
        <div className="space-y-5">
            <div>
                <p className="text-base text-text">{pack.name}</p>
                <p className="text-sm text-muted">{pack.body}</p>
            </div>

            <section className="space-y-2">
                <h3 className="text-base font-bold text-text">Stages</h3>
                {pack.stages.length === 0 ? (
                    <p className="text-sm text-muted">{NOT_STATED}</p>
                ) : (
                    <ul className="flex flex-wrap gap-2">
                        {pack.stages.map(s => (
                            <li key={s.id}><Badge tone="primary">{s.name}</Badge></li>
                        ))}
                    </ul>
                )}
            </section>

            <section className="space-y-3">
                <h3 className="text-base font-bold text-text">Papers</h3>
                {pack.stages.map(stage => (
                    <div key={stage.id} className="space-y-2">
                        <h4 className="text-sm font-semibold text-muted">{stage.name}</h4>
                        {stage.papers.length === 0 ? (
                            <p className="text-sm text-muted">{NOT_STATED}</p>
                        ) : (
                            <ul className="space-y-2">
                                {stage.papers.map(p => <PaperRow key={p.id} paper={p} />)}
                            </ul>
                        )}
                    </div>
                ))}
            </section>

            <section className="space-y-2">
                <h3 className="text-base font-bold text-text">Upcoming official dates</h3>
                {upcoming.length === 0 ? (
                    <p className="text-sm text-muted">No official date published yet.</p>
                ) : (
                    <ul className="space-y-1">
                        {upcoming.map(u => (
                            <li key={`${u.year}-${u.stageId}`} className="flex justify-between gap-3 text-sm">
                                <span className="text-text">{u.stageName} ({u.year})</span>
                                <span className="font-medium text-text">{formatDateKey(u.date)}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <section className="space-y-2">
                <h3 className="text-base font-bold text-text">Sources</h3>
                {sources.length === 0 ? (
                    <p className="text-sm text-muted">{NOT_STATED}</p>
                ) : (
                    <ul className="space-y-1">
                        {sources.map(s => (
                            <li key={s.url} className="flex min-h-11 flex-wrap items-center gap-2">
                                <a
                                    href={s.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="min-w-0 break-words text-sm font-medium text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                                >
                                    {s.title}
                                </a>
                                {isOfficialSource(s.url, pack.officialSite) ? <Badge tone="success">Official</Badge> : null}
                            </li>
                        ))}
                    </ul>
                )}
                <p className="text-sm text-muted">
                    Last verified: {pack.lastVerified ? formatDateKey(pack.lastVerified) : NOT_STATED}
                </p>
            </section>

            {pages.length > 0 ? (
                <section className="space-y-2" aria-labelledby="official-pages-heading">
                    <h3 id="official-pages-heading" className="text-base font-bold text-text">Official pages</h3>
                    <p className="text-sm text-muted">
                        Exam bodies sometimes move their PDFs. If a source above stops opening, the latest notice is
                        listed on these pages.
                    </p>
                    <ul className="space-y-1">
                        {pages.map(r => (
                            <li key={r.id} className="flex min-h-11 items-center">
                                <a
                                    href={r.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="min-w-0 break-words text-sm font-medium text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                                >
                                    {r.title}
                                </a>
                            </li>
                        ))}
                    </ul>
                </section>
            ) : null}
        </div>
    );
}

export function PackDetailsSheet({ open, onClose, title, pack }: {
    open: boolean;
    onClose: () => void;
    title: string;
    pack: ExamPack | null;
}) {
    return (
        <Sheet open={open} onClose={onClose} title={title}>
            {pack ? <Details pack={pack} /> : <p className="text-sm text-muted">Details are not available yet.</p>}
        </Sheet>
    );
}
