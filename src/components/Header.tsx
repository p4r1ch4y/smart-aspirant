'use client';

import { useTracker } from '@/context/TrackerContext';

export default function Header() {
    const { toggleMobileMenu } = useTracker();

    return (
        <header className="h-16 flex items-center justify-between px-6 border-b border-gray-200 dark:border-gray-800 bg-surface-light dark:bg-surface-dark sticky top-0 z-10">
            {/* Mobile Menu Toggle */}
            <button
                onClick={toggleMobileMenu}
                className="md:hidden text-gray-500 dark:text-gray-400 mr-4 p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors"
                aria-label="Toggle menu"
            >
                <span className="material-symbols-outlined">menu</span>
            </button>

            {/* Search */}
            <div className="flex-1 max-w-lg">
                <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 group-focus-within:text-primary transition-colors">
                        <span className="material-symbols-outlined text-[20px]">search</span>
                    </div>
                    <input
                        className="block w-full pl-10 pr-3 py-2 border border-transparent rounded-lg leading-5 bg-gray-100 dark:bg-background-dark text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:bg-white dark:focus:bg-surface-dark-hover focus:ring-1 focus:ring-primary focus:border-primary sm:text-sm transition-all"
                        placeholder="Search topics, exams, or resources..."
                        type="text"
                    />
                </div>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-4 ml-6">
                <button className="relative p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-background-dark rounded-full transition-colors">
                    <span className="material-symbols-outlined text-[24px]">notifications</span>
                    <span className="absolute top-2 right-2 block h-2 w-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-surface-dark"></span>
                </button>
                <div className="h-8 w-[1px] bg-gray-200 dark:bg-gray-700 mx-2"></div>
                <button className="flex items-center gap-3 focus:outline-none">
                    <div
                        className="w-10 h-10 rounded-full bg-cover bg-center border-2 border-primary/20"
                        style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuDkP_k297cP50fYoZAvgK_Txj2CzMZP4S-006UBYHLsq_IDOnzk3JeC98A8yu8bqtR-QprQgEAT6VDUFIUMfIro-K0-6b_SyL0x4c-9zj4bS7ajw6nGwfnO0JVDTSxr3lt2mRIlhDnxp1KZo8Qfu9lQGpKh_t1KMfZv2yh4o-TiuZyJeX5HXbkkJMrKZsCjMKYkd80-JLLhyy0n-132IAXq7-WvJW5Rtr6GuCTjbAz7QDTxvz3Xh9EFKQry6i-D8t1BhGH_ikJbRv_0')" }}
                    ></div>
                    <div className="hidden lg:block text-left">
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">Officer Sharma</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Pro Plan</p>
                    </div>
                    <span className="material-symbols-outlined text-gray-400 hidden lg:block">expand_more</span>
                </button>
            </div>
        </header>
    );
}
