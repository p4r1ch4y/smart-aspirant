'use client';

import { useState } from 'react';
import { useTracker } from '@/context/TrackerContext';
import { Button, Sheet } from '@/design-kit/ui';

/** Same choices as the old sidebar dialog: keep data on this device, or clear it. */
export function LogoutSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { signOut } = useTracker();
    const [signingOut, setSigningOut] = useState(false);
    const [error, setError] = useState('');

    const handle = async (clearDevice: boolean) => {
        setSigningOut(true);
        setError('');
        try {
            await signOut(clearDevice);
            onClose();
        } catch (e) {
            setError(e instanceof Error && e.message ? e.message : 'Could not log out. Please try again.');
        } finally {
            setSigningOut(false);
        }
    };

    const close = () => {
        setError('');
        onClose();
    };

    return (
        <Sheet open={open} onClose={() => (signingOut ? undefined : close())} title="Log out">
            <div className="space-y-4">
                <p className="text-sm text-muted">
                    Your synced data stays in your account. Do you also want to remove the copy on this device?
                    Choose that on a shared computer.
                </p>
                {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
                <div className="flex flex-col gap-2">
                    <Button disabled={signingOut} onClick={() => handle(false)}>
                        Log out, keep data on this device
                    </Button>
                    <Button variant="danger" disabled={signingOut} onClick={() => handle(true)}>
                        Log out and clear this device (also removes your AI key)
                    </Button>
                    <Button variant="ghost" disabled={signingOut} onClick={close}>
                        Cancel
                    </Button>
                </div>
            </div>
        </Sheet>
    );
}
