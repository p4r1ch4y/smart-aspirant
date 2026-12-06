'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cx } from './cx';
import { ABOVE_NAV_AND_DOCK } from './dock';
import { Icon } from './Icon';
import { IconButton } from './IconButton';

export type ToastTone = 'info' | 'success' | 'danger';

interface ToastItem {
    id: number;
    message: string;
    tone: ToastTone;
}

interface ToastApi {
    show: (message: string, tone?: ToastTone) => number;
    dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastApi | null>(null);
const AUTO_DISMISS_MS = 4000;
const TONE_ICON: Record<ToastTone, string> = { info: 'info', success: 'check_circle', danger: 'error' };
const TONE_COLOR: Record<ToastTone, string> = { info: 'text-primary', success: 'text-success', danger: 'text-danger' };

export function ToastProvider({ children }: { children: ReactNode }) {
    const [items, setItems] = useState<ToastItem[]>([]);
    const nextId = useRef(1);
    const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

    const dismiss = useCallback((id: number) => {
        const t = timers.current.get(id);
        if (t) clearTimeout(t);
        timers.current.delete(id);
        setItems((cur) => cur.filter((i) => i.id !== id));
    }, []);

    const show = useCallback(
        (message: string, tone: ToastTone = 'info') => {
            const id = nextId.current++;
            setItems((cur) => [...cur.slice(-2), { id, message, tone }]);
            timers.current.set(id, setTimeout(() => dismiss(id), AUTO_DISMISS_MS));
            return id;
        },
        [dismiss],
    );

    useEffect(() => {
        const map = timers.current;
        return () => map.forEach((t) => clearTimeout(t));
    }, []);

    const api = useMemo(() => ({ show, dismiss }), [show, dismiss]);

    return (
        <ToastContext.Provider value={api}>
            {children}
            {/* --bottom-nav-h and --dock-h lift phone toasts above the tab bar and the docked Next-up bar. */}
            <div
                className={cx(
                    'pointer-events-none fixed inset-x-4 z-[60] flex flex-col gap-2',
                    ABOVE_NAV_AND_DOCK,
                    'sm:inset-x-auto sm:bottom-auto sm:right-4 sm:top-4 sm:w-96',
                )}
            >
                {items.map((t) => (
                    <div
                        key={t.id}
                        role="status"
                        className="pointer-events-auto flex min-h-14 items-center gap-3 rounded-card border border-border bg-surface py-1 pl-4 pr-1 text-text shadow-float animate-toast-in"
                    >
                        <Icon name={TONE_ICON[t.tone]} className={cx('text-xl', TONE_COLOR[t.tone])} />
                        <p className="flex-1 text-sm">{t.message}</p>
                        <IconButton icon="close" aria-label="Dismiss notification" onClick={() => dismiss(t.id)} />
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast(): ToastApi {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
    return ctx;
}
