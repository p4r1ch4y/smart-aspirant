'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useTracker } from '@/context/TrackerContext';
import { useRouter } from 'next/navigation';

type Message = {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    isThinking?: boolean;
};

export default function GlobalChat() {
    const { state, addVideoCourse, saveVideoNote } = useTracker();
    const router = useRouter();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        { id: '1', role: 'assistant', content: "Hi! I'm your UPSC Co-pilot. I can help you manage your study plan, creating video courses, or taking notes. Try 'Create a course from this URL' or 'Take a note'." }
    ]);
    const [input, setInput] = useState('');
    const [isThinking, setIsThinking] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isOpen]);

    const handleSend = async () => {
        if (!input.trim()) return;

        const userMsg: Message = { id: Date.now().toString(), role: 'user', content: input };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsThinking(true);

        // --- Mock AI Logic / Tool Calling ---
        const lowerInput = input.toLowerCase();
        let responseContent = "I'm not sure how to do that yet.";

        setTimeout(() => {
            if (lowerInput.includes('navigate') || lowerInput.includes('go to')) {
                if (lowerInput.includes('dashboard')) {
                    router.push('/dashboard');
                    responseContent = "Navigating to Dashboard...";
                } else if (lowerInput.includes('resources')) {
                    router.push('/resources');
                    responseContent = "Opening Resources...";
                } else if (lowerInput.includes('tracker')) {
                    router.push('/adaptive-tracker');
                    responseContent = "Opening Tracker...";
                } else {
                    responseContent = "Where would you like to go? (Dashboard, Resources, Tracker)";
                }
            } else if (lowerInput.includes('create course') || lowerInput.includes('import')) {
                // Mock smart import interaction
                responseContent = "I can help with that. Please paste the YouTube URL.";
            } else if (lowerInput.includes('youtube.com')) {
                // Heuristic: If user pastes a URL, assume they want to import it if in context
                const courseId = Date.now().toString();
                addVideoCourse({
                    id: courseId,
                    title: 'AI Imported Course',
                    instructor: 'AI Agent',
                    description: 'Imported via Global Chat',
                    progress: 0,
                    totalLessons: 1,
                    thumbnail: 'bg-indigo-900',
                    isPlaylist: false,
                    videos: [{
                        id: `v-${courseId}`,
                        title: 'Imported Video',
                        duration: '10:00',
                        videoId: 'dQw4w9WgXcQ', // Mock ID
                        completed: false
                    }]
                });
                responseContent = "I've created a new course from that link! Check your Video Library.";
            } else if (lowerInput.includes('note') || lowerInput.includes('remind')) {
                saveVideoNote('global-note', input);
                responseContent = "I've saved that to your notes.";
            }

            setMessages(prev => [...prev, { id: Date.now().toString(), role: 'assistant', content: responseContent }]);
            setIsThinking(false);
        }, 1000);
    };

    return (
        <>
            {/* Toggle Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="fixed bottom-6 right-6 z-50 p-4 bg-primary text-white rounded-full shadow-2xl hover:scale-110 transition-transform flex items-center justify-center animate-in fade-in zoom-in"
                title="Ask AI Agent"
            >
                <span className="material-symbols-outlined text-3xl">smart_toy</span>
            </button>

            {/* Chat Window */}
            {isOpen && (
                <div className="fixed bottom-24 right-6 z-50 w-96 h-[500px] bg-surface-light dark:bg-surface-dark rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 fade-in duration-300">
                    {/* Header */}
                    <div className="p-4 bg-primary/10 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center">
                        <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-primary">smart_toy</span>
                            <h3 className="font-bold text-gray-900 dark:text-white">Aspirant Co-pilot</h3>
                        </div>
                        <button onClick={() => setIsOpen(false)} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">
                            <span className="material-symbols-outlined">close</span>
                        </button>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 dark:bg-gray-900/50">
                        {messages.map(msg => (
                            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${msg.role === 'user'
                                        ? 'bg-primary text-white rounded-tr-none'
                                        : 'bg-white dark:bg-zinc-800 text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-gray-700 rounded-tl-none shadow-sm'
                                    }`}>
                                    {msg.content}
                                </div>
                            </div>
                        ))}
                        {isThinking && (
                            <div className="flex justify-start">
                                <div className="bg-white dark:bg-zinc-800 p-3 rounded-2xl rounded-tl-none border border-gray-200 dark:border-gray-700 shadow-sm flex gap-1">
                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-75"></div>
                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-150"></div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input */}
                    <div className="p-3 bg-surface-light dark:bg-surface-dark border-t border-gray-200 dark:border-gray-800">
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                placeholder="Ask me anything..."
                                className="flex-1 bg-gray-100 dark:bg-zinc-900 border-none rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-primary/50"
                            />
                            <button
                                onClick={handleSend}
                                disabled={!input.trim() || isThinking}
                                className="p-2 bg-primary text-white rounded-xl hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <span className="material-symbols-outlined">send</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
