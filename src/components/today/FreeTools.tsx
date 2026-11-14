import { Card, CardHeader, Icon } from '@/design-kit/ui';

const TOOLS = [
    { name: 'Gemini', note: 'Guided Learning for tough topics', href: 'https://gemini.google.com/app', icon: 'auto_awesome' },
    { name: 'NotebookLM', note: 'Study your own notes and PDFs', href: 'https://notebooklm.google.com', icon: 'book_2' },
    { name: 'NCERT textbooks', note: 'Free official textbooks', href: 'https://ncert.nic.in/textbook.php', icon: 'menu_book' },
    { name: 'National Digital Library', note: 'Free books and papers', href: 'https://ndl.iitkgp.ac.in', icon: 'local_library' },
];

export function FreeTools() {
    return (
        <Card>
            <CardHeader title="Study with free tools" />
            <ul className="flex flex-col">
                {TOOLS.map(t => (
                    <li key={t.href}>
                        <a
                            href={t.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex min-h-14 items-center gap-3 rounded-control px-1 py-2 hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                            <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-surface-2 text-primary">
                                <Icon name={t.icon} className="text-xl" />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-base font-medium text-text">{t.name}</span>
                                <span className="block truncate text-sm text-muted">{t.note}</span>
                            </span>
                            <Icon name="open_in_new" className="text-xl text-muted" />
                            <span className="sr-only">(opens in a new tab)</span>
                        </a>
                    </li>
                ))}
            </ul>
        </Card>
    );
}
