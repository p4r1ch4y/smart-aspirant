'use client';
import { useState } from 'react';
import { Button, Sheet } from '@/design-kit/ui';
import { leadCard, whyLocal } from '@/domain/planner/why';
import type { TodayCard } from '@/domain/planner/today';
import { aiErrorMessage } from '@/services/geminiService';
import { aiWhyNote } from '@/services/plannerAi';
import { AiGate } from './AiGate';
interface Props {
    open: boolean;
    onClose: () => void;
    cards: TodayCard[];
    cap: number;
    energy: 'low' | 'normal';
    welcomeBack: boolean;
}
/** "Why does today look like this?" The local explanation always shows; an AI note comes only on tap. */
export function WhySheet(props: Props) {
    return (
        <Sheet open={props.open} onClose={props.onClose} title="Why today looks like this">
            <WhyBody {...props} />
        </Sheet>
    );
}
function WhyBody({ cards, cap, energy, welcomeBack }: Props) {
    const [busy, setBusy] = useState(false);
    const [note, setNote] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const lead = leadCard(cards);
    const ask = async () => {
        if (!lead) return;
        setBusy(true);
        setError(null);
        try {
            setNote(await aiWhyNote({ topic: lead.title, kind: lead.kind === 'review' ? 'review' : 'new', daysSince: null }));
        } catch (e) {
            setError(aiErrorMessage(e));
        } finally {
            setBusy(false);
        }
    };
    return (
        <div className="flex flex-col gap-4">
            <ul className="flex list-disc flex-col gap-2 pl-5 text-base text-text">
                {whyLocal(cards, cap, energy, welcomeBack).map(line => <li key={line}>{line}</li>)}
            </ul>
            {lead ? (
                <div className="flex flex-col gap-2 border-t border-border pt-4">
                    <AiGate sends="one topic name">
                        {note ? null : (
                            <Button variant="secondary" icon="auto_awesome" loading={busy} onClick={() => void ask()}>
                                Add a short AI note
                            </Button>
                        )}
                    </AiGate>
                    {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
                    {note ? <p role="status" className="rounded-control bg-surface-2 p-3 text-base text-text">{note}</p> : null}
                </div>
            ) : null}
        </div>
    );
}
