'use client';

import { usePathname } from 'next/navigation';
import { useTracker } from '@/context/TrackerContext';
import { Icon, ListRow, Sheet } from '@/design-kit/ui';
import { SECONDARY_ITEMS, isItemActive, type NavItem } from './navConfig';

/** Ids of the pages the avatar menu lists, in order. */
export const ACCOUNT_ITEM_IDS = ['settings', 'exams', 'planner', 'disclaimer'] as const;

const ITEMS: NavItem[] = ACCOUNT_ITEM_IDS.map((id) => SECONDARY_ITEMS.find((i) => i.id === id)!);

/** Opened from the avatar: profile and app pages, plus Log out when signed in. */
export function AccountSheet({
    open, onClose, onLogout, name,
}: { open: boolean; onClose: () => void; onLogout: () => void; name: string }) {
    const { isSignedIn } = useTracker();
    const pathname = usePathname();

    return (
        <Sheet open={open} onClose={onClose} title={name}>
            <div
                className="space-y-1"
                onClick={(e) => {
                    if ((e.target as HTMLElement).closest('a')) onClose();
                }}
            >
                <p className="px-3 pb-2 text-sm text-muted">
                    {isSignedIn ? 'Signed in, syncing' : 'Guest. Your data stays on this device.'}
                </p>
                {ITEMS.map((item) => (
                    <ListRow
                        key={item.id}
                        href={item.href}
                        icon={item.icon}
                        title={item.label}
                        subtitle={item.description}
                        trailing={
                            isItemActive(pathname, item) ? (
                                <>
                                    <Icon name="check_circle" className="text-xl text-primary" />
                                    <span className="sr-only">Current page</span>
                                </>
                            ) : undefined
                        }
                    />
                ))}
                {isSignedIn ? (
                    <ListRow
                        icon="logout"
                        title="Log out"
                        onClick={() => {
                            onClose();
                            onLogout();
                        }}
                    />
                ) : null}
            </div>
        </Sheet>
    );
}
