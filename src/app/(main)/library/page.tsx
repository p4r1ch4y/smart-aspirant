'use client';

import React, { useCallback, useState, useSyncExternalStore } from 'react';
import type { A2uiAction } from '@/a2ui';
import { ADD_LINK_ACTION, savedAction } from '@/a2ui/surfaces/featureActions';
import { PageAction } from '@/components/pageAction/PageAction';
import { QuickLinksCard } from '@/components/quicklinks/QuickLinksCard';
import { useTracker } from '@/context/TrackerContext';
import { Badge, Field, INPUT_CLASS } from '@/components/exams/ui';
import { Button, Card, EmptyState, FOCUS_RING, Icon, IconButton, Sheet, cx, useToast } from '@/design-kit/ui';
import { toLocalDateKey } from '@/utils/date';

// Types
interface Note {
    id: string;
    title: string;
    content: string;
    date: string;
    type: 'custom' | 'task';
    tags?: string[];
}

interface Resource {
    id: string;
    title: string;
    type: 'PDF' | 'Website' | 'Article' | 'Video';
    url: string;
    date: string;
}

interface Book {
    id: string;
    title: string;
    color: string;
}

type TabId = 'NOTES' | 'RESOURCES';

const BOOK_COLORS = ['bg-primary', 'bg-success', 'bg-warning', 'bg-danger', 'bg-muted'];

const RESOURCE_STYLE: Record<Resource['type'], { icon: string; tile: string }> = {
    PDF: { icon: 'picture_as_pdf', tile: 'bg-danger/15 text-danger' },
    Video: { icon: 'play_circle', tile: 'bg-danger/15 text-danger' },
    Article: { icon: 'article', tile: 'bg-success/15 text-success' },
    Website: { icon: 'link', tile: 'bg-primary/15 text-primary' },
};

const TRUSTED_LIBRARIES = [
    { name: 'Free UPSC', url: 'https://freeupsc.org/', icon: 'school' },
    { name: 'NDL Education', url: 'https://ndl.education.gov.in/home', icon: 'library_books' },
    { name: 'NDL IIT KGP', url: 'https://ndl.iitkgp.ac.in/', icon: 'menu_book' },
];

const TEXTAREA_CLASS = `${INPUT_CLASS} resize-none py-2`;

const LIBRARY_STORAGE_KEY = 'aspirant_library_v1';

const DEFAULT_RESOURCES: Resource[] = [
    { id: '1', title: 'NCERT Official Textbooks', type: 'Website', url: 'https://ncert.nic.in/textbook.php', date: '2026-11-15' },
    { id: '2', title: 'NDL Education', type: 'Website', url: 'https://ndl.education.gov.in/home', date: '2026-11-15' },
    { id: '3', title: 'NDL IIT Kharagpur', type: 'Website', url: 'https://ndl.iitkgp.ac.in/', date: '2026-11-15' },
    { id: '4', title: 'Press Information Bureau (PIB)', type: 'Website', url: 'https://pib.gov.in/', date: '2026-11-15' },
    { id: '5', title: 'Economic Survey (Ministry of Finance)', type: 'Website', url: 'https://www.indiabudget.gov.in/economicsurvey/', date: '2026-11-15' },
];

const DEFAULT_BOOKS: Book[] = [
    { id: '1', title: 'Polity (Laxmikanth)', color: 'bg-danger' },
    { id: '2', title: 'History (Spectrum)', color: 'bg-primary' },
    { id: '3', title: 'Geography (NCERT)', color: 'bg-success' },
];

function sanitizeExternalUrl(raw: string): string | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
        const u = new URL(candidate);
        return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null;
    } catch {
        return null;
    }
}

interface LibraryStore {
    customNotes: Note[];
    resources: Resource[];
    books: Book[];
}

const DEFAULT_STORE: LibraryStore = {
    customNotes: [],
    resources: DEFAULT_RESOURCES,
    books: DEFAULT_BOOKS,
};

let cachedRaw: string | null = null;
let cachedStore: LibraryStore = DEFAULT_STORE;
const listeners = new Set<() => void>();

function subscribeLibrary(cb: () => void) {
    listeners.add(cb);
    const onStorage = (e: StorageEvent) => {
        if (e.key === LIBRARY_STORAGE_KEY) cb();
    };
    window.addEventListener('storage', onStorage);
    return () => {
        listeners.delete(cb);
        window.removeEventListener('storage', onStorage);
    };
}

function getLibrarySnapshot(): LibraryStore {
    try {
        const raw = localStorage.getItem(LIBRARY_STORAGE_KEY);
        if (raw === cachedRaw) return cachedStore;
        cachedRaw = raw;
        if (!raw) {
            cachedStore = DEFAULT_STORE;
            return cachedStore;
        }
        const parsed = JSON.parse(raw) as Partial<LibraryStore>;
        cachedStore = {
            customNotes: Array.isArray(parsed.customNotes) ? parsed.customNotes : DEFAULT_STORE.customNotes,
            resources: Array.isArray(parsed.resources)
                ? parsed.resources.filter(r => sanitizeExternalUrl(r.url) !== null)
                : DEFAULT_STORE.resources,
            books: Array.isArray(parsed.books) ? parsed.books : DEFAULT_STORE.books,
        };
        return cachedStore;
    } catch {
        return DEFAULT_STORE;
    }
}

function writeLibraryStore(next: LibraryStore) {
    const serialized = JSON.stringify(next);
    cachedRaw = serialized;
    cachedStore = next;
    try {
        localStorage.setItem(LIBRARY_STORAGE_KEY, serialized);
    } catch {
        // Storage may be full or blocked.
    }
    listeners.forEach(cb => cb());
}

const SAVED_ACTION = savedAction();

export default function LibraryPage() {
    const { state } = useTracker();
    const toast = useToast();

    // --- State ---
    const [activeTab, setActiveTab] = useState<TabId>('NOTES');
    const [showAddNote, setShowAddNote] = useState(false);
    const [showAddResource, setShowAddResource] = useState(false);
    const [showManageBooks, setShowManageBooks] = useState(false);

    const store = useSyncExternalStore(subscribeLibrary, getLibrarySnapshot, () => DEFAULT_STORE);
    const { customNotes, resources, books } = store;
    const [newNote, setNewNote] = useState({ title: '', content: '' });
    const [newResource, setNewResource] = useState<{ title: string; url: string; type: Resource['type'] }>({ title: '', url: '', type: 'Website' });
    const [newBookTitle, setNewBookTitle] = useState('');

    // --- Derived Data ---
    const taskNotes: Note[] = state.history.flatMap(day =>
        day.tasks
            .filter(t => t.status === 'COMPLETED' && t.notes)
            .map(t => ({
                id: t.id,
                title: `${t.subject}: ${t.topic}`,
                content: t.notes || '',
                date: day.date,
                type: 'task',
                tags: [t.subject]
            }))
    );

    const allNotes = [...customNotes, ...taskNotes].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const tabs: { id: TabId; label: string; count: number }[] = [
        { id: 'NOTES', label: 'My Notes', count: allNotes.length },
        { id: 'RESOURCES', label: 'Resources & Links', count: resources.length },
    ];

    // --- Handlers ---
    const handleSaveNote = () => {
        if (!newNote.title || !newNote.content) return;
        const note: Note = {
            id: Date.now().toString(),
            title: newNote.title,
            content: newNote.content,
            date: toLocalDateKey(),
            type: 'custom',
            tags: ['Personal']
        };
        writeLibraryStore({ ...store, customNotes: [note, ...customNotes] });
        setNewNote({ title: '', content: '' });
        setShowAddNote(false);
    };

    const handleSaveResource = () => {
        if (!newResource.title.trim() || !newResource.url.trim()) return;
        const safeUrl = sanitizeExternalUrl(newResource.url);
        if (!safeUrl) {
            toast.show('Enter a valid http:// or https:// web address.', 'danger');
            return;
        }
        const resource: Resource = {
            id: Date.now().toString(),
            title: newResource.title.trim(),
            type: newResource.type,
            url: safeUrl,
            date: toLocalDateKey()
        };
        writeLibraryStore({ ...store, resources: [resource, ...resources] });
        setNewResource({ title: '', url: '', type: 'Website' });
        setShowAddResource(false);
    };

    const handleDeleteNote = (id: string) => {
        writeLibraryStore({ ...store, customNotes: customNotes.filter(n => n.id !== id) });
    };

    const handleDeleteResource = (id: string) => {
        writeLibraryStore({ ...store, resources: resources.filter(r => r.id !== id) });
    };

    const handleAddBook = () => {
        if (!newBookTitle) return;
        const randomColor = BOOK_COLORS[Math.floor(Math.random() * BOOK_COLORS.length)];
        writeLibraryStore({ ...store, books: [...books, { id: Date.now().toString(), title: newBookTitle, color: randomColor }] });
        setNewBookTitle('');
    };

    const handleRemoveBook = (id: string) => {
        writeLibraryStore({ ...store, books: books.filter(b => b.id !== id) });
    };

    // The docked "Add a link" action opens the add sheet on the Links tab.
    const onPageAction = useCallback((a: A2uiAction) => {
        if (a.name !== ADD_LINK_ACTION) return false;
        setActiveTab('RESOURCES');
        setShowAddResource(true);
        return true;
    }, []);

    const onTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        const idx = tabs.findIndex(t => t.id === activeTab);
        let next: number;
        if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        else return;
        e.preventDefault();
        setActiveTab(tabs[next].id);
        e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
    };

    return (
        // pb-24 on phones keeps the end of the page clear of the docked "Add a link" bar.
        <div className="space-y-6 pb-24 sm:pb-0">
            <header className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-text">Saved</h1>
                    <p className="mt-1 text-base text-muted">Your pinned links, notes and reading list in one place.</p>
                </div>
                <Button icon="edit_note" variant="secondary" onClick={() => setShowAddNote(true)} className="self-start md:self-auto">
                    Create Note
                </Button>
            </header>

            <PageAction surfaceId="saved-action" action={SAVED_ACTION} onPageAction={onPageAction} />

            {/* Pinned free resources first: the links people come back for most. */}
            <QuickLinksCard />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Main Content */}
                <div className="space-y-4 lg:col-span-2">
                    <div role="tablist" aria-label="Library sections" onKeyDown={onTabKeyDown} className="flex gap-2 border-b border-border">
                        {tabs.map(tab => {
                            const selected = tab.id === activeTab;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    id={`library-tab-${tab.id}`}
                                    aria-selected={selected}
                                    aria-controls={`library-panel-${tab.id}`}
                                    tabIndex={selected ? 0 : -1}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={cx(
                                        '-mb-px inline-flex min-h-11 items-center whitespace-nowrap border-b-2 px-3 text-sm font-semibold transition-colors',
                                        FOCUS_RING,
                                        selected ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-text',
                                    )}
                                >
                                    {tab.label} ({tab.count})
                                </button>
                            );
                        })}
                    </div>

                    {activeTab === 'NOTES' && (
                        <div
                            role="tabpanel"
                            id="library-panel-NOTES"
                            aria-labelledby="library-tab-NOTES"
                            tabIndex={0}
                            className={cx('space-y-4 rounded-card', FOCUS_RING)}
                        >
                            {allNotes.length > 0 ? (
                                allNotes.map((note) => (
                                    <Card key={note.id} className="space-y-3">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex min-w-0 items-center gap-2">
                                                {note.type === 'custom' && <Icon name="edit_note" className="text-xl text-primary" />}
                                                {note.type === 'task' && <Icon name="check_circle" className="text-xl text-success" />}
                                                <h3 className="min-w-0 break-words text-base font-bold text-text">{note.title}</h3>
                                            </div>
                                            <div className="flex shrink-0 items-center gap-1">
                                                <span className="text-xs text-muted">{note.date}</span>
                                                {note.type === 'custom' ? (
                                                    <IconButton
                                                        icon="delete"
                                                        aria-label={`Delete note ${note.title}`}
                                                        onClick={() => handleDeleteNote(note.id)}
                                                    />
                                                ) : null}
                                            </div>
                                        </div>
                                        <p className="whitespace-pre-wrap rounded-control border border-border bg-surface-2 p-3 text-sm leading-relaxed text-text">
                                            {note.content}
                                        </p>
                                        {note.tags && note.tags.length > 0 && (
                                            <div className="flex flex-wrap gap-2">
                                                {note.tags.map(tag => (
                                                    <Badge key={tag}>#{tag}</Badge>
                                                ))}
                                            </div>
                                        )}
                                    </Card>
                                ))
                            ) : (
                                <Card className="border-dashed">
                                    <EmptyState
                                        icon="description"
                                        message="No notes found. Create customized notes or complete tasks with reflections."
                                        action={{ label: 'Create Note', onClick: () => setShowAddNote(true) }}
                                    />
                                </Card>
                            )}
                        </div>
                    )}

                    {activeTab === 'RESOURCES' && (
                        <div
                            role="tabpanel"
                            id="library-panel-RESOURCES"
                            aria-labelledby="library-tab-RESOURCES"
                            className="grid grid-cols-1 gap-3 md:grid-cols-2"
                        >
                            {resources.map((res) => {
                                const style = RESOURCE_STYLE[res.type];
                                return (
                                    <div
                                        key={res.id}
                                        className="flex min-h-14 items-center gap-1 rounded-card border border-border bg-surface pr-1 transition-colors hover:bg-surface-2"
                                    >
                                        <a
                                            href={res.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={cx('flex min-w-0 flex-1 items-center gap-3 rounded-card p-4', FOCUS_RING)}
                                        >
                                            <span className={cx('flex size-10 shrink-0 items-center justify-center rounded-control', style.tile)}>
                                                <Icon name={style.icon} className="text-xl" />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-base font-semibold text-text">{res.title}</span>
                                                <span className="block text-sm text-muted">{res.type}, {res.date}</span>
                                            </span>
                                            <Icon name="open_in_new" className="text-xl text-muted" />
                                            <span className="sr-only">(opens in a new tab)</span>
                                        </a>
                                        <IconButton
                                            icon="delete"
                                            aria-label={`Remove ${res.title}`}
                                            onClick={() => handleDeleteResource(res.id)}
                                        />
                                    </div>
                                );
                            })}
                            <button
                                type="button"
                                onClick={() => setShowAddResource(true)}
                                className={cx(
                                    'flex min-h-14 flex-col items-center justify-center gap-1 rounded-card border border-dashed border-border p-4 text-muted transition-colors hover:bg-surface-2 hover:text-text',
                                    FOCUS_RING,
                                )}
                            >
                                <Icon name="add_link" className="text-2xl" />
                                <span className="text-sm font-semibold">Add New Resource</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* Sidebar */}
                <div className="space-y-6 lg:col-span-1">
                    <Card className="space-y-4">
                        <div>
                            <h2 className="text-xl font-bold leading-7 text-text">Digital Bookshelf</h2>
                            <p className="mt-1 text-sm text-muted">You have {books.length} books in your library.</p>
                        </div>
                        <div className="flex min-h-10 -space-x-3">
                            {books.slice(0, 5).map((book) => (
                                <div
                                    key={book.id}
                                    className={cx('h-10 w-8 rounded border border-surface shadow-sm', book.color)}
                                    title={book.title}
                                    aria-hidden="true"
                                ></div>
                            ))}
                            {books.length > 5 && (
                                <div className="flex h-10 w-8 items-center justify-center rounded border border-border bg-surface-2 text-xs font-bold text-text">
                                    +{books.length - 5}
                                </div>
                            )}
                        </div>
                        <Button variant="secondary" className="w-full" onClick={() => setShowManageBooks(true)}>
                            Manage Books
                        </Button>
                    </Card>

                    <Card>
                        <h2 className="mb-2 text-xl font-bold leading-7 text-text">Trusted Libraries</h2>
                        <ul className="space-y-1">
                            {TRUSTED_LIBRARIES.map(lib => (
                                <li key={lib.url}>
                                    <a
                                        href={lib.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={cx(
                                            'flex min-h-12 items-center gap-3 rounded-control px-2 py-1 transition-colors hover:bg-surface-2',
                                            FOCUS_RING,
                                        )}
                                    >
                                        <Icon name={lib.icon} className="text-xl text-primary" />
                                        <span className="flex-1 text-base font-medium text-text">{lib.name}</span>
                                        <Icon name="open_in_new" className="text-xl text-muted" />
                                        <span className="sr-only">(opens in a new tab)</span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </Card>
                </div>
            </div>

            {/* Add Note */}
            <Sheet open={showAddNote} onClose={() => setShowAddNote(false)} title="Create New Note">
                <form
                    className="space-y-4"
                    onSubmit={e => {
                        e.preventDefault();
                        handleSaveNote();
                    }}
                >
                    <Field label="Note title" htmlFor="note-title">
                        <input
                            id="note-title"
                            type="text"
                            placeholder="Note Title"
                            autoComplete="off"
                            className={INPUT_CLASS}
                            value={newNote.title}
                            onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
                        />
                    </Field>
                    <Field label="Note" htmlFor="note-content">
                        <textarea
                            id="note-content"
                            placeholder="Write your note here..."
                            rows={6}
                            className={TEXTAREA_CLASS}
                            value={newNote.content}
                            onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
                        ></textarea>
                    </Field>
                    <div className="flex flex-wrap justify-end gap-2">
                        <Button variant="ghost" onClick={() => setShowAddNote(false)}>Cancel</Button>
                        <Button type="submit" disabled={!newNote.title || !newNote.content}>Save Note</Button>
                    </div>
                </form>
            </Sheet>

            {/* Add Resource */}
            <Sheet open={showAddResource} onClose={() => setShowAddResource(false)} title="Add New Resource">
                <form
                    className="space-y-4"
                    onSubmit={e => {
                        e.preventDefault();
                        handleSaveResource();
                    }}
                >
                    <Field label="Resource title" htmlFor="resource-title">
                        <input
                            id="resource-title"
                            type="text"
                            placeholder="Resource Title"
                            autoComplete="off"
                            className={INPUT_CLASS}
                            value={newResource.title}
                            onChange={(e) => setNewResource({ ...newResource, title: e.target.value })}
                        />
                    </Field>
                    <Field label="Link" htmlFor="resource-url">
                        <input
                            id="resource-url"
                            type="text"
                            inputMode="url"
                            autoCapitalize="none"
                            autoComplete="off"
                            placeholder="URL (e.g. google.com)"
                            className={INPUT_CLASS}
                            value={newResource.url}
                            onChange={(e) => setNewResource({ ...newResource, url: e.target.value })}
                        />
                    </Field>
                    <Field label="Type" htmlFor="resource-type">
                        <select
                            id="resource-type"
                            className={INPUT_CLASS}
                            value={newResource.type}
                            onChange={(e) => setNewResource({ ...newResource, type: e.target.value as Resource['type'] })}
                        >
                            <option value="Website">Website</option>
                            <option value="PDF">PDF</option>
                            <option value="Article">Article</option>
                            <option value="Video">Video</option>
                        </select>
                    </Field>
                    <div className="flex flex-wrap justify-end gap-2">
                        <Button variant="ghost" onClick={() => setShowAddResource(false)}>Cancel</Button>
                        <Button type="submit" disabled={!newResource.title || !newResource.url}>Add Resource</Button>
                    </div>
                </form>
            </Sheet>

            {/* Manage Books */}
            <Sheet open={showManageBooks} onClose={() => setShowManageBooks(false)} title="Manage Bookshelf">
                <div className="space-y-4">
                    <div className="flex items-end gap-2">
                        <div className="flex-1">
                            <Field label="Book title" htmlFor="book-title">
                                <input
                                    id="book-title"
                                    type="text"
                                    placeholder="Book Title..."
                                    autoComplete="off"
                                    className={INPUT_CLASS}
                                    value={newBookTitle}
                                    onChange={(e) => setNewBookTitle(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddBook()}
                                />
                            </Field>
                        </div>
                        <IconButton icon="add" variant="secondary" aria-label="Add book" onClick={handleAddBook} />
                    </div>

                    <ul className="space-y-2">
                        {books.length > 0 ? books.map(book => (
                            <li key={book.id} className="flex min-h-14 items-center justify-between gap-2 rounded-control bg-surface-2 py-1 pl-3 pr-1">
                                <div className="flex min-w-0 items-center gap-3">
                                    <div className={cx('h-10 w-3 shrink-0 rounded-sm', book.color)}></div>
                                    <span className="min-w-0 break-words text-base font-medium text-text">{book.title}</span>
                                </div>
                                <IconButton icon="delete" aria-label={`Remove ${book.title}`} onClick={() => handleRemoveBook(book.id)} />
                            </li>
                        )) : (
                            <li className="py-4 text-center text-base text-muted">No books on your shelf.</li>
                        )}
                    </ul>

                    <Button variant="secondary" className="w-full" onClick={() => setShowManageBooks(false)}>Done</Button>
                </div>
            </Sheet>
        </div>
    );
}
