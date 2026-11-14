'use client';

import { useTracker } from '@/context/TrackerContext';
import { Icon, ListRow, Sheet } from '@/design-kit/ui';
import { MORE_SHEET_ITEMS, SECONDARY_ITEMS, isItemActive } from './navConfig';
import { usePathname } from 'next/navigation';

/** Secondary destinations. On rails (tablet) Exams is already a primary item, so it is omitted there. */
export function MoreSheet({ open, onClose, onLogout }: { open: boolean; onClose: () => void; onLogout: () => void }) {
    const { isSignedIn } = useTracker();
    const pathname = usePathname();
    // Phones list Exams here; from 640 px it lives in the rail, so hide that row with CSS.
    return (
        <Sheet open={open} onClose={onClose} title="More">
            {/* Row clicks bubble here so any navigation closes the sheet. */}
            <div className="space-y-1" onClick={onClose}>
                {MORE_SHEET_ITEMS.map((item) => {
                    const active = isItemActive(pathname, item);
                    const isSecondary = SECONDARY_ITEMS.includes(item);
                    return (
                        <div key={item.id} className={isSecondary ? undefined : 'sm:hidden'}> 
                            <ListRow
                                href={item.href}
                                icon={item.icon}
                                title={item.label}
                                trailing={
                                    active ? (
                                        <>
                                            <Icon name="check_circle" className="text-xl text-primary" />
                                            <span className="sr-only">Current page</span>
                                        </>
                                    ) : undefined
                                }
                            />
                        </div>
                    );
                })}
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
