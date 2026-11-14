'use client';

import React, { useSyncExternalStore } from 'react';

const QUOTES = [
    { text: "You have to dream before your dreams can come true.", author: "Dr. A.P.J. Abdul Kalam" },
    { text: "Arise, awake, and stop not till the goal is reached.", author: "Swami Vivekananda" },
    { text: "Be the change that you wish to see in the world.", author: "Mahatma Gandhi" },
    { text: "Life should be great rather than long.", author: "Dr. B.R. Ambedkar" },
    { text: "Education is the best friend. An educated person is respected everywhere.", author: "Chanakya" },
    { text: "You can't cross the sea merely by standing and staring at the water.", author: "Rabindranath Tagore" },
    { text: "One individual may die for an idea, but that idea will, after his death, incarnate itself in a thousand lives.", author: "Subhas Chandra Bose" },
    { text: "They may kill me, but they cannot kill my ideas. They can crush my body, but they will not be able to crush my spirit.", author: "Bhagat Singh" },
    { text: "Ask the right questions, and nature will open the doors to her secrets.", author: "C.V. Raman" },
    { text: "Manpower without Unity is not a strength unless it is harmonized and united properly, then it becomes a spiritual power.", author: "Sardar Vallabhbhai Patel" },
    { text: "The mind is everything. What you think you become.", author: "Gautama Buddha" },
    { text: "None can destroy iron, but its own rust can. Likewise, none can destroy a person, but his own mindset can.", author: "Ratan Tata" },
    { text: "Time is not measured by the passing of years but by what one does, what one feels, and what one achieves.", author: "Jawaharlal Nehru" },
    { text: "Have a bias toward action - let's see something happen now.", author: "Indira Gandhi" },
    { text: "An equation for me has no meaning unless it expresses a thought of God.", author: "Srinivasa Ramanujan" },
    { text: "Victory and defeat are a part of life, which are to be viewed with equanimity.", author: "Atal Bihari Vajpayee" },
    { text: "If I was given a choice between being a just and a free woman, I would choose to be the latter.", author: "Sarojini Naidu" },
    { text: "Yesterday is gone. Tomorrow has not yet come. We have only today. Let us begin.", author: "Mother Teresa" },
    { text: "Discipline and united action are the real source of strength for the nation.", author: "Lal Bahadur Shastri" },
    { text: "Take up one idea. Make that one idea your life - think of it, dream of it, live on it.", author: "Swami Vivekananda" },
    { text: "Look at the sky. We are not alone. The whole universe is friendly to us and conspires only to give the best to those who dream and work.", author: "Dr. A.P.J. Abdul Kalam" },
    { text: "Strength does not come from physical capacity. It comes from an indomitable will.", author: "Mahatma Gandhi" },
    { text: "Cultivation of mind should be the ultimate aim of human existence.", author: "Dr. B.R. Ambedkar" },
    { text: "It is very easy to defeat someone, but it is very hard to win someone.", author: "Dr. A.P.J. Abdul Kalam" },
    { text: "Comfort is no test of truth. Truth is often far from being comfortable.", author: "Swami Vivekananda" },
    { text: "Success is not final, failure is not fatal: It is the courage to continue that counts.", author: "Winston Churchill" }, // Kept one classic
];

const subscribeNoop = () => () => {};

const getServerQuote = () => QUOTES[0];

const getTodaysQuote = () => {
    // Simple day-of-year hash to pick a quote
    const today = new Date();
    const start = new Date(today.getFullYear(), 0, 0);
    const diff = (+today - +start) + ((start.getTimezoneOffset() - today.getTimezoneOffset()) * 60 * 1000);
    const oneDay = 1000 * 60 * 60 * 24;
    const dayOfYear = Math.floor(diff / oneDay);
    return QUOTES[dayOfYear % QUOTES.length];
};

export default function QuoteCard() {
    // Server render (and hydration) shows the first quote; the client then switches to today's quote.
    const quote = useSyncExternalStore(subscribeNoop, getTodaysQuote, getServerQuote);

    return (
        <div className="lg:col-span-6 bg-surface-light dark:bg-surface-dark rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-800 flex flex-col md:flex-row gap-6 items-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent to-gray-50 dark:to-white/5 pointer-events-none"></div>
            <div className="flex-1 z-10">
                <div className="flex items-center gap-2 mb-3">
                    <span className="bg-purple-500/10 text-purple-500 p-1.5 rounded-lg">
                        <span className="material-symbols-outlined text-[20px]">lightbulb</span>
                    </span>
                    <span className="text-sm font-bold text-purple-500 uppercase tracking-wide">Daily Wisdom</span>
                </div>
                <blockquote className="text-lg md:text-xl font-medium text-gray-800 dark:text-gray-100 leading-relaxed italic">
                    &quot;{quote.text}&quot;
                </blockquote>
                <p className="mt-4 text-sm font-semibold text-gray-500 dark:text-gray-400">— {quote.author}</p>
            </div>
            <div
                className="w-full md:w-1/3 h-32 md:h-full rounded-xl bg-cover bg-center shrink-0 shadow-inner"
                style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuAnyd3amiwZhhiFEOP6yGKKxxumm-DdMNKYuRMIfZQ-yha5Uovc6dCJ4YtUFAoyzj-ctEm1ktUG_Ky5Z4cBuMglyI3-E0Th3FkM5grMzHvaFRWVan8AN-W9cZdrTQXi07N77Y7YLypwlXYOPa6aVaSpeRPxo45dvcY4uoYhMy7mqZOwh38URoA41NZxlObNXvuR0J91xrQ5gKGgQXkgr5poHOLbdg659GedgrQxnMuftJ9NWiJsXbnYJp_xdikBhZCLA3Tu4zscWUJG')" }}
            ></div>
        </div>
    );
}
