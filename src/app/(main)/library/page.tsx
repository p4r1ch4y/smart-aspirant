'use client';

import React, { useState } from 'react';
import { useTracker } from '@/context/TrackerContext';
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

export default function LibraryPage() {
    const { state } = useTracker();

    // --- State ---
    const [activeTab, setActiveTab] = useState<'NOTES' | 'RESOURCES'>('NOTES');
    const [showAddNote, setShowAddNote] = useState(false);
    const [showAddResource, setShowAddResource] = useState(false);
    const [showManageBooks, setShowManageBooks] = useState(false);

    // Initial Data
    const [customNotes, setCustomNotes] = useState<Note[]>([]);
    const [resources, setResources] = useState<Resource[]>([
        { id: '1', title: 'Free UPSC Materials', type: 'Website', url: 'https://freeupsc.org/', date: '2024-01-15' },
        { id: '2', title: 'NDL Education', type: 'Website', url: 'https://ndl.education.gov.in/home', date: '2024-01-15' },
        { id: '3', title: 'NDL IIT Kharagpur', type: 'Website', url: 'https://ndl.iitkgp.ac.in/', date: '2024-01-15' },
        { id: '4', title: 'ISSF Strategies', type: 'Website', url: 'https://issf.org.in/', date: '2024-01-15' },
        { id: '5', title: 'Drishti IAS Blog', type: 'Website', url: 'https://www.drishtiias.com/blog/', date: '2024-01-15' },
        { id: '6', title: 'Economic Survey 2024 Summary', type: 'PDF', url: '#', date: '2024-02-01' },
    ]);
    const [books, setBooks] = useState<Book[]>([
        { id: '1', title: 'Polity (Laxmikanth)', color: 'bg-red-500' },
        { id: '2', title: 'History (Spectrum)', color: 'bg-blue-500' },
        { id: '3', title: 'Geography (NCERT)', color: 'bg-green-500' },
    ]);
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
        setCustomNotes([note, ...customNotes]);
        setNewNote({ title: '', content: '' });
        setShowAddNote(false);
    };

    const handleSaveResource = () => {
        if (!newResource.title || !newResource.url) return;
        const resource: Resource = {
            id: Date.now().toString(),
            title: newResource.title,
            type: newResource.type,
            url: newResource.url.startsWith('http') ? newResource.url : `https://${newResource.url}`,
            date: toLocalDateKey()
        };
        setResources([resource, ...resources]);
        setNewResource({ title: '', url: '', type: 'Website' });
        setShowAddResource(false);
    };

    const handleAddBook = () => {
        if (!newBookTitle) return;
        const colors = ['bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500', 'bg-purple-500', 'bg-pink-500', 'bg-indigo-500'];
        const randomColor = colors[Math.floor(Math.random() * colors.length)];
        setBooks([...books, { id: Date.now().toString(), title: newBookTitle, color: randomColor }]);
        setNewBookTitle('');
    };

    const handleRemoveBook = (id: string) => {
        setBooks(books.filter(b => b.id !== id));
    };

    return (
        <div className="space-y-8 relative">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">My Library</h2>
                    <p className="text-gray-500 dark:text-gray-400 mt-2">Your central hub for notes, saved resources, and reading lists.</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => setShowAddNote(true)}
                        className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors flex items-center gap-2"
                    >
                        <span className="material-symbols-outlined text-sm">edit_note</span> Create Note
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Tabs */}
                    <div className="flex border-b border-gray-200 dark:border-gray-700">
                        <button
                            onClick={() => setActiveTab('NOTES')}
                            className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors mr-6 ${activeTab === 'NOTES' ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}
                        >
                            My Notes ({allNotes.length})
                        </button>
                        <button
                            onClick={() => setActiveTab('RESOURCES')}
                            className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'RESOURCES' ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}
                        >
                            Resources & Links ({resources.length})
                        </button>
                    </div>

                    {/* Notes View */}
                    {activeTab === 'NOTES' && (
                        <div className="space-y-4">
                            {allNotes.length > 0 ? (
                                allNotes.map((note) => (
                                    <div key={note.id} className="bg-surface-light dark:bg-surface-dark rounded-xl p-5 border border-gray-200 dark:border-gray-800 hover:border-primary/30 transition-colors group relative">
                                        <div className="flex items-start justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                {note.type === 'custom' && <span className="material-symbols-outlined text-indigo-500 text-lg">edit_note</span>}
                                                {note.type === 'task' && <span className="material-symbols-outlined text-green-500 text-lg">check_circle</span>}
                                                <h4 className="font-bold text-gray-900 dark:text-white">{note.title}</h4>
                                            </div>
                                            <span className="text-[10px] text-gray-400">{note.date}</span>
                                        </div>
                                        <p className="text-gray-600 dark:text-gray-300 text-sm whitespace-pre-wrap leading-relaxed bg-gray-50 dark:bg-black/20 p-3 rounded-lg border border-gray-100 dark:border-gray-800">
                                            {note.content}
                                        </p>
                                        <div className="flex gap-2 mt-3">
                                            {note.tags?.map(tag => (
                                                <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 font-medium">#{tag}</span>
                                            ))}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-12 bg-surface-light dark:bg-surface-dark rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
                                    <span className="material-symbols-outlined text-4xl text-gray-300 mb-2">description</span>
                                    <p className="text-gray-500">No notes found. Create customized notes or complete tasks with reflections.</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Resources View (also visible in sidebar, but expanded here if strictly needed, currently tab switches view) */}
                    {activeTab === 'RESOURCES' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {resources.map((res) => (
                                <a
                                    key={res.id}
                                    href={res.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block p-4 rounded-xl bg-surface-light dark:bg-surface-dark border border-gray-200 dark:border-gray-800 hover:border-primary/50 hover:shadow-md transition-all group"
                                >
                                    <div className="flex items-start justify-between mb-2">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${res.type === 'PDF' ? 'bg-red-100 text-red-600' :
                                                    res.type === 'Video' ? 'bg-red-100 text-red-600' :
                                                        res.type === 'Article' ? 'bg-green-100 text-green-600' :
                                                            'bg-blue-100 text-blue-600'
                                                }`}>
                                                <span className="material-symbols-outlined text-lg">
                                                    {res.type === 'PDF' ? 'picture_as_pdf' :
                                                        res.type === 'Video' ? 'play_circle' :
                                                            res.type === 'Article' ? 'article' : 'link'}
                                                </span>
                                            </div>
                                            <div>
                                                <h4 className="font-semibold text-gray-900 dark:text-white text-sm group-hover:text-primary transition-colors line-clamp-1">{res.title}</h4>
                                                <span className="text-xs text-gray-500">{res.type} • {res.date}</span>
                                            </div>
                                        </div>
                                        <span className="material-symbols-outlined text-gray-400 group-hover:text-primary text-sm">open_in_new</span>
                                    </div>
                                </a>
                            ))}
                            <button
                                onClick={() => setShowAddResource(true)}
                                className="flex flex-col items-center justify-center p-4 rounded-xl border border-dashed border-gray-300 dark:border-gray-700 text-gray-500 hover:bg-gray-50 dark:hover:bg-surface-dark-hover transition-colors gap-2"
                            >
                                <span className="material-symbols-outlined text-2xl">add_link</span>
                                <span className="text-sm font-medium">Add New Resource</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* Sidebar */}
                <div className="lg:col-span-1 space-y-6">
                    {/* Bookshelf Widget */}
                    <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl p-5 text-white relative overflow-hidden">
                        <div className="relative z-10">
                            <h3 className="font-bold text-lg mb-2">Digital Bookshelf</h3>
                            <p className="text-sm opacity-90 mb-4">You have {books.length} books in your library.</p>
                            <div className="flex -space-x-3 mb-6 min-h-[40px]">
                                {books.slice(0, 5).map((book, i) => (
                                    <div key={book.id} className={`w-8 h-10 ${book.color} rounded border border-white/20 shadow-lg transform hover:-translate-y-1 transition-transform`} title={book.title}></div>
                                ))}
                                {books.length > 5 && (
                                    <div className="w-8 h-10 bg-gray-800 rounded border border-white/20 shadow-lg flex items-center justify-center text-xs font-bold text-white">+{books.length - 5}</div>
                                )}
                            </div>
                            <button
                                onClick={() => setShowManageBooks(true)}
                                className="w-full bg-white/20 hover:bg-white/30 backdrop-blur-sm py-2 rounded-lg text-sm font-semibold transition-colors"
                            >
                                Manage Books
                            </button>
                        </div>
                    </div>

                    {/* Quick Links / Trusted Libraries */}
                    <div className="bg-surface-light dark:bg-surface-dark rounded-xl border border-gray-200 dark:border-gray-800 p-5">
                        <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider mb-4">Trusted Libraries</h3>
                        <div className="space-y-2">
                            <a href="https://freeupsc.org/" target="_blank" className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 group transition-colors">
                                <span className="material-symbols-outlined text-orange-500">school</span>
                                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-primary">Free UPSC</span>
                            </a>
                            <a href="https://ndl.education.gov.in/home" target="_blank" className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 group transition-colors">
                                <span className="material-symbols-outlined text-blue-500">library_books</span>
                                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-primary">NDL Education</span>
                            </a>
                            <a href="https://ndl.iitkgp.ac.in/" target="_blank" className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 group transition-colors">
                                <span className="material-symbols-outlined text-indigo-500">menu_book</span>
                                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-primary">NDL IIT KGP</span>
                            </a>
                        </div>
                    </div>
                </div>
            </div>

            {/* --- Modals --- */}

            {/* Add Note Modal */}
            {showAddNote && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-surface-light dark:bg-surface-dark rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in fade-in zoom-in duration-200">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Create New Note</h3>
                            <button onClick={() => setShowAddNote(false)} className="text-gray-400 hover:text-gray-600"><span className="material-symbols-outlined">close</span></button>
                        </div>
                        <input
                            type="text"
                            placeholder="Note Title"
                            className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                            value={newNote.title}
                            onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
                        />
                        <textarea
                            placeholder="Write your note here..."
                            rows={6}
                            className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                            value={newNote.content}
                            onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
                        ></textarea>
                        <div className="flex justify-end gap-2 pt-2">
                            <button onClick={() => setShowAddNote(false)} className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5">Cancel</button>
                            <button onClick={handleSaveNote} className="px-4 py-2 rounded-lg text-sm font-medium bg-primary text-white hover:bg-primary-dark">Save Note</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add Resource Modal */}
            {showAddResource && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-surface-light dark:bg-surface-dark rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in fade-in zoom-in duration-200">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Add New Resource</h3>
                            <button onClick={() => setShowAddResource(false)} className="text-gray-400 hover:text-gray-600"><span className="material-symbols-outlined">close</span></button>
                        </div>
                        <div className="space-y-3">
                            <input
                                type="text"
                                placeholder="Resource Title"
                                className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                                value={newResource.title}
                                onChange={(e) => setNewResource({ ...newResource, title: e.target.value })}
                            />
                            <input
                                type="text"
                                placeholder="URL (e.g. google.com)"
                                className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                                value={newResource.url}
                                onChange={(e) => setNewResource({ ...newResource, url: e.target.value })}
                            />
                            <select
                                className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                                value={newResource.type}
                                onChange={(e) => setNewResource({ ...newResource, type: e.target.value as Resource['type'] })}
                            >
                                <option value="Website">Website</option>
                                <option value="PDF">PDF</option>
                                <option value="Article">Article</option>
                                <option value="Video">Video</option>
                            </select>
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <button onClick={() => setShowAddResource(false)} className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5">Cancel</button>
                            <button onClick={handleSaveResource} className="px-4 py-2 rounded-lg text-sm font-medium bg-primary text-white hover:bg-primary-dark">Add Resource</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Manage Books Modal */}
            {showManageBooks && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-surface-light dark:bg-surface-dark rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in fade-in zoom-in duration-200 max-h-[80vh] flex flex-col">
                        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-800 pb-3">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Manage Bookshelf</h3>
                            <button onClick={() => setShowManageBooks(false)} className="text-gray-400 hover:text-gray-600"><span className="material-symbols-outlined">close</span></button>
                        </div>

                        <div className="flex gap-2">
                            <input
                                type="text"
                                placeholder="Book Title..."
                                className="flex-1 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                                value={newBookTitle}
                                onChange={(e) => setNewBookTitle(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleAddBook()}
                            />
                            <button onClick={handleAddBook} className="bg-primary text-white p-2 rounded-lg hover:bg-primary-dark transition-colors">
                                <span className="material-symbols-outlined">add</span>
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                            {books.length > 0 ? books.map(book => (
                                <div key={book.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 group">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-3 h-10 ${book.color} rounded-sm`}></div>
                                        <span className="text-sm font-medium text-gray-900 dark:text-white">{book.title}</span>
                                    </div>
                                    <button onClick={() => handleRemoveBook(book.id)} className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all">
                                        <span className="material-symbols-outlined text-lg">delete</span>
                                    </button>
                                </div>
                            )) : (
                                <p className="text-center text-gray-500 text-sm py-4">No books on your shelf.</p>
                            )}
                        </div>

                        <div className="pt-2">
                            <button onClick={() => setShowManageBooks(false)} className="w-full px-4 py-2 rounded-lg text-sm font-medium bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-white/10">Done</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
