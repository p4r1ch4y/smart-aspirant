'use client';

import { useState } from 'react';
import { addTarget, useTargets } from '@/db';
import { CATALOG, FAMILY_LABELS, type CatalogEntry } from '@/data/exams/catalog';
import { Button, Card, useToast } from '@/design-kit/ui';
import { errorMessage, groupByFamily } from './helpers';
import { PackDetailsSheet } from './PackDetailsSheet';
import { Badge, Skeleton } from './ui';
import { useCatalogPacks, type CatalogPackState } from './useCatalogPacks';

function CatalogCard({ entry, state, added, onDetails }: {
    entry: CatalogEntry;
    state: CatalogPackState;
    added: boolean;
    onDetails: () => void;
}) {
    const toast = useToast();
    const [busy, setBusy] = useState(false);
    const missing = state.status === 'missing';

    const add = async () => {
        setBusy(true);
        try {
            await addTarget({ examId: entry.id });
        } catch (e) {
            toast.show(errorMessage(e), 'danger');
        } finally {
            setBusy(false);
        }
    };

    return (
        <Card className="flex flex-col gap-3">
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-lg font-bold text-text">{entry.shortName}</h4>
                    {missing ? <Badge tone="warning">Coming soon</Badge> : null}
                </div>
                <p className="text-base text-text">{entry.name}</p>
                <p className="text-sm text-muted">{entry.body}</p>
            </div>
            <div className="flex flex-wrap gap-2">
                <Button variant="secondary" icon="info" onClick={onDetails} disabled={missing}>Details</Button>
                <Button
                    icon={added ? 'check' : 'add'}
                    variant={added ? 'secondary' : 'primary'}
                    onClick={add}
                    loading={busy}
                    disabled={added || missing}
                >
                    {added ? 'Added' : 'Add'}
                </Button>
            </div>
        </Card>
    );
}

export function CatalogSection() {
    const packs = useCatalogPacks();
    const targets = useTargets();
    const [detailsId, setDetailsId] = useState<string | null>(null);
    const addedIds = new Set((targets ?? []).map(t => t.examId));
    const detailsState = detailsId && packs ? packs[detailsId] : undefined;
    const detailsEntry = CATALOG.find(e => e.id === detailsId);

    return (
        <section aria-labelledby="catalog-h" className="space-y-4">
            <h2 id="catalog-h" className="text-2xl font-bold text-text">Add an exam</h2>
            {packs === undefined || targets === undefined ? (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {[0, 1, 2].map(i => <Card key={i}><Skeleton className="h-28 w-full" /></Card>)}
                </div>
            ) : (
                groupByFamily(CATALOG).map(group => (
                    <div key={group.family} className="space-y-2">
                        <h3 className="text-lg font-semibold text-muted">{FAMILY_LABELS[group.family]}</h3>
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                            {group.entries.map(entry => (
                                <CatalogCard
                                    key={entry.id}
                                    entry={entry}
                                    state={packs[entry.id] ?? { status: 'missing' }}
                                    added={addedIds.has(entry.id)}
                                    onDetails={() => setDetailsId(entry.id)}
                                />
                            ))}
                        </div>
                    </div>
                ))
            )}
            {detailsEntry ? (
                <PackDetailsSheet
                    open
                    onClose={() => setDetailsId(null)}
                    title={detailsEntry.shortName}
                    pack={detailsState?.status === 'ready' ? detailsState.pack : null}
                />
            ) : null}
        </section>
    );
}
