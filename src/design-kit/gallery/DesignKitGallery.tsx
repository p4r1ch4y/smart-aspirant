'use client';

import { useState, type ReactNode } from 'react';
import {
    Button,
    Card,
    CardHeader,
    Chip,
    EmptyState,
    IconButton,
    ListRow,
    ProgressBar,
    ProgressRing,
    Segmented,
    Sheet,
    ToastProvider,
    useToast,
} from '@/design-kit/ui';
import { ThemeToggle } from '@/design-kit/theme/ThemeToggle';
import { useTheme } from '@/design-kit/theme/useTheme';
import { ACCENTS } from '@/design-kit/theme/themeCore';

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="space-y-3">
            <h2 className="text-xl font-bold">{title}</h2>
            <div className="flex flex-wrap items-center gap-3">{children}</div>
        </section>
    );
}

const COLOR_TOKENS = [
    'bg-primary', 'bg-bg', 'bg-surface', 'bg-surface-2', 'bg-border',
    'bg-text', 'bg-muted', 'bg-success', 'bg-warning', 'bg-danger',
];

function Gallery() {
    const toast = useToast();
    const { accent, setAccent, resolved } = useTheme();
    const [sheet, setSheet] = useState(false);
    const [filter, setFilter] = useState('all');
    const [seg, setSeg] = useState('week');
    const [chips, setChips] = useState<Record<string, boolean>>({ UPSC: true, SSC: false });

    return (
        <div>
            <main className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-6">
                <header className="space-y-3">
                    <h1 className="text-3xl font-extrabold lg:text-4xl">Design kit</h1>
                    <p className="text-muted">Visual review of every UI kit component. Resolved mode: {resolved}.</p>
                    <ThemeToggle />
                    <div role="radiogroup" aria-label="Accent colour" className="flex flex-wrap gap-2">
                        {ACCENTS.map((a) => (
                            <Chip key={a.id} selected={accent === a.id} onClick={() => setAccent(a.id)}>
                                {a.name}
                            </Chip>
                        ))}
                    </div>
                </header>

                <Section title="Colour tokens">
                    {COLOR_TOKENS.map((c) => (
                        <div key={c} className="flex w-28 flex-col gap-1 text-xs text-muted">
                            <span className={`h-10 rounded-control border border-border ${c}`} />
                            {c.slice(3)}
                        </div>
                    ))}
                </Section>

                <Section title="Button">
                    <Button>Primary</Button>
                    <Button variant="secondary">Secondary</Button>
                    <Button variant="ghost">Ghost</Button>
                    <Button variant="danger">Danger</Button>
                    <Button icon="play_arrow">With icon</Button>
                    <Button loading>Loading</Button>
                    <Button disabled>Disabled</Button>
                    <Button size="lg" icon="timer">Start focus (lg)</Button>
                    <Button href="/dashboard" variant="secondary">As link</Button>
                </Section>

                <Section title="IconButton">
                    <IconButton icon="search" aria-label="Search" />
                    <IconButton icon="settings" aria-label="Settings" variant="secondary" />
                    <IconButton icon="delete" aria-label="Delete" disabled />
                </Section>

                <Section title="Chip">
                    {Object.keys(chips).map((k) => (
                        <Chip key={k} selected={chips[k]} onClick={() => setChips((c) => ({ ...c, [k]: !c[k] }))}>
                            {k}
                        </Chip>
                    ))}
                    <Chip icon="filter_list">With icon</Chip>
                </Section>

                <Section title="Segmented">
                    <Segmented
                        aria-label="Filter"
                        value={filter}
                        onChange={setFilter}
                        options={[{ value: 'all', label: 'All' }, { value: 'todo', label: 'To do' }, { value: 'done', label: 'Done' }]}
                    />
                    <Segmented
                        aria-label="Range"
                        value={seg}
                        onChange={setSeg}
                        options={[{ value: 'week', label: 'Week', icon: 'date_range' }, { value: 'month', label: 'Month', icon: 'calendar_month' }]}
                    />
                </Section>

                <section className="space-y-3">
                    <h2 className="text-xl font-bold">Card and ListRow</h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Card>
                            <CardHeader title="Card title" action={<Button variant="ghost">Action</Button>} />
                            <p className="text-muted">Body text on a surface with a border and 16 px radius.</p>
                        </Card>
                        <Card className="p-2 sm:p-2">
                            <ListRow icon="menu_book" title="Link row" subtitle="Opens a page" href="/dashboard" />
                            <ListRow icon="timer" title="Button row" subtitle="Runs an action" onClick={() => toast.show('Row tapped')} />
                            <ListRow icon="toggle_on" title="Custom trailing" trailing={<span className="text-sm text-muted">On</span>} onClick={() => {}} />
                        </Card>
                    </div>
                </section>

                <section className="space-y-3">
                    <h2 className="text-xl font-bold">Progress</h2>
                    <div className="flex flex-wrap items-center gap-6">
                        <div className="w-64 space-y-3">
                            <ProgressBar value={0} label="Empty" />
                            <ProgressBar value={45} label="Syllabus covered" />
                            <ProgressBar value={100} label="Complete" />
                        </div>
                        <ProgressRing value={72} label="Weekly goal">72%</ProgressRing>
                        <ProgressRing value={20} label="Small ring" size={64} stroke={6} />
                    </div>
                </section>

                <section className="space-y-3">
                    <h2 className="text-xl font-bold">EmptyState</h2>
                    <Card>
                        <EmptyState icon="inbox" message="Nothing here yet. Add your first item to get started." action={{ label: 'Add item', onClick: () => toast.show('Add tapped', 'success') }} />
                    </Card>
                </section>

                <Section title="Sheet and Toast">
                    <Button variant="secondary" onClick={() => setSheet(true)}>Open sheet</Button>
                    <Button variant="secondary" onClick={() => toast.show('Saved on this device', 'success')}>Success toast</Button>
                    <Button variant="secondary" onClick={() => toast.show('Heads up')}>Info toast</Button>
                    <Button variant="secondary" onClick={() => toast.show('Something failed', 'danger')}>Danger toast</Button>
                </Section>

                <Sheet open={sheet} onClose={() => setSheet(false)} title="Sheet title">
                    <p className="mb-4 text-muted">Bottom sheet under 640 px, centered dialog above. Esc, backdrop and the close button dismiss it.</p>
                    <label className="mb-4 block text-sm font-medium">
                        Example field
                        <input className="mt-1 block min-h-11 w-full rounded-control border border-border bg-bg px-3 text-base" />
                    </label>
                    <Button onClick={() => setSheet(false)}>Done</Button>
                </Sheet>
            </main>
        </div>
    );
}

export function DesignKitGallery() {
    return (
        <ToastProvider>
            <Gallery />
        </ToastProvider>
    );
}
