'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import {
    clearLocalDb,
    exportLocalDbBackup,
    hasIndexedDb,
    importLocalDbBackup,
    type LocalDbBackup,
} from '@/db';
import { useTracker } from '@/context/TrackerContext';
import { Button, Card, CardHeader, Icon, useToast } from '@/design-kit/ui';
import { clearSavedState, validateState } from '@/utils/storage';
import { toLocalDateKey } from '@/utils/date';
import { clearGeminiKey } from '@/services/ai/keyStore';

interface UnifiedBackup {
    format: 'smart-aspirant-backup';
    version: 1;
    exportedAt: number;
    db: LocalDbBackup | null;
    planner: unknown;
    library: unknown;
}

const LIBRARY_STORAGE_KEY = 'aspirant_library_v1';

export default function DataBackupSettings() {
    const toast = useToast();
    const { state, updateState } = useTracker();
    const fileRef = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [resetArmed, setResetArmed] = useState(false);

    const handleExport = async () => {
        setBusy(true);
        try {
            const dbBackup = hasIndexedDb() ? await exportLocalDbBackup() : null;
            let library: unknown = null;
            try {
                const rawLib = localStorage.getItem(LIBRARY_STORAGE_KEY);
                if (rawLib) library = JSON.parse(rawLib);
            } catch {
                library = null;
            }
            const payload: UnifiedBackup = {
                format: 'smart-aspirant-backup',
                version: 1,
                exportedAt: Date.now(),
                db: dbBackup,
                planner: state,
                library,
            };
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `smart-aspirant-backup-${toLocalDateKey()}.json`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
            toast.show('Backup downloaded.', 'success');
        } catch (err) {
            toast.show(err instanceof Error ? err.message : 'Could not export backup.', 'danger');
        } finally {
            setBusy(false);
        }
    };

    const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        setBusy(true);
        try {
            const text = await file.text();
            const parsed = JSON.parse(text) as Partial<UnifiedBackup>;
            if (parsed.format === 'smart-aspirant-backup' && parsed.version === 1) {
                if (parsed.db && hasIndexedDb()) {
                    await importLocalDbBackup(parsed.db);
                }
                if (validateState(parsed.planner)) {
                    updateState(parsed.planner);
                }
                if (parsed.library && typeof parsed.library === 'object') {
                    localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(parsed.library));
                }
                toast.show('Backup restored.', 'success');
            } else if (validateState(parsed)) {
                updateState(parsed);
                toast.show('Planner backup restored.', 'success');
            } else {
                toast.show('Unrecognized backup file.', 'danger');
            }
        } catch {
            toast.show('Could not read that backup file.', 'danger');
        } finally {
            setBusy(false);
        }
    };

    const handleReset = async () => {
        if (!resetArmed) {
            setResetArmed(true);
            return;
        }
        setBusy(true);
        try {
            if (hasIndexedDb()) await clearLocalDb();
            clearSavedState();
            clearGeminiKey();
            localStorage.removeItem(LIBRARY_STORAGE_KEY);
            localStorage.removeItem('aspirant_focus_timer');
            localStorage.removeItem('aspirant_wellness_daily');
            toast.show('Local data cleared. Reloading...', 'info');
            setTimeout(() => window.location.assign('/welcome'), 400);
        } catch {
            toast.show('Could not clear all local data.', 'danger');
            setBusy(false);
        }
    };

    return (
        <Card id="backup" className="space-y-4">
            <CardHeader title="Data & backup" />
            <p className="text-sm text-muted">
                All your exams, syllabus progress, spaced-repetition schedules, focus sessions, notes, and planner tasks live on this device.
                Download a backup before switching devices or clearing browser storage.
            </p>
            <div className="flex flex-wrap gap-3">
                <Button variant="secondary" icon="download" loading={busy} onClick={() => void handleExport()}>
                    Export full backup
                </Button>
                <input
                    ref={fileRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={e => void handleFile(e)}
                    className="hidden"
                />
                <Button variant="secondary" icon="upload" disabled={busy} onClick={() => fileRef.current?.click()}>
                    Restore backup
                </Button>
            </div>
            <div className="border-t border-border pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-start gap-2 text-sm text-muted">
                        <Icon name="warning" className="mt-0.5 text-lg text-danger" />
                        <span>Reset removes all local exams, progress, sessions, notes, and your saved AI key from this browser.</span>
                    </div>
                    <Button variant="danger" loading={busy} onClick={() => void handleReset()}>
                        {resetArmed ? 'Tap again to erase everything' : 'Clear local data'}
                    </Button>
                </div>
            </div>
        </Card>
    );
}
