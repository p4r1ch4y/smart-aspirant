import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { getDb } from '@/db/db';
import { addCourse, clearAttendance, deleteCourse, listAttendance, markAttendance } from '@/db/plannerRepo';
import { clearLocalDb, exportLocalDbBackup, importLocalDbBackup } from '@/db/repo';
beforeEach(async () => {
    const db = getDb()!;
    await Promise.all(db.tables.map(t => t.clear()));
});
describe('course attendance', () => {
    it('allows one mark per course per day', async () => {
        const c = await addCourse({ name: 'GS batch' });
        const row = await markAttendance(c.id, '2026-12-09', 'attended');
        expect(row).toMatchObject({ id: `${c.id}:2026-12-09`, status: 'attended', deletedAt: null });
        await expect(markAttendance(c.id, '2026-12-09', 'missed')).rejects.toThrow(/already marked/i);
        await expect(markAttendance(c.id, '2026-12-09', 'attended')).rejects.toThrow(/already marked/i);
        expect(await listAttendance()).toHaveLength(1);
        expect((await listAttendance())[0].status).toBe('attended');
    });
    it('keeps courses and days apart', async () => {
        const a = await addCourse({ name: 'A' });
        const b = await addCourse({ name: 'B' });
        await markAttendance(a.id, '2026-12-09', 'attended');
        await markAttendance(b.id, '2026-12-09', 'missed');
        await markAttendance(a.id, '2026-12-10', 'missed');
        expect(await listAttendance()).toHaveLength(3);
    });
    it('undo is a soft delete and the day can be marked again', async () => {
        const c = await addCourse({ name: 'A' });
        await markAttendance(c.id, '2026-12-09', 'missed');
        await clearAttendance(c.id, '2026-12-09');
        expect(await listAttendance()).toEqual([]);
        expect((await getDb()!.courseAttendance.get(`${c.id}:2026-12-09`))?.deletedAt).not.toBeNull();
        await markAttendance(c.id, '2026-12-09', 'attended');
        expect((await listAttendance())[0]).toMatchObject({ status: 'attended', deletedAt: null });
    });
    it('rejects bad input and removed courses; a removed course hides its marks', async () => {
        const c = await addCourse({ name: 'A' });
        await expect(markAttendance(c.id, '2026-02-31', 'attended')).rejects.toThrow(/date/i);
        await expect(markAttendance(c.id, '2026-12-09', 'late' as never)).rejects.toThrow();
        await expect(markAttendance('nope', '2026-12-09', 'attended')).rejects.toThrow(/no longer exists/i);
        await markAttendance(c.id, '2026-12-09', 'attended');
        await deleteCourse(c.id);
        expect(await listAttendance()).toEqual([]);
        await expect(markAttendance(c.id, '2026-12-10', 'attended')).rejects.toThrow(/no longer exists/i);
    });
    it('is part of backup, restore and clear; old backups without it still restore', async () => {
        const c = await addCourse({ name: 'A' });
        await markAttendance(c.id, '2026-12-09', 'attended');
        const backup = await exportLocalDbBackup();
        expect(backup.courseAttendance).toHaveLength(1);
        await clearLocalDb();
        expect(await getDb()!.courseAttendance.count()).toBe(0);
        await importLocalDbBackup(backup);
        expect(await listAttendance()).toHaveLength(1);
        const { courseAttendance: _drop, ...old } = backup;
        void _drop;
        await importLocalDbBackup(old);
        expect(await getDb()!.courseAttendance.count()).toBe(0);
        await expect(importLocalDbBackup({ ...backup, courseAttendance: 'x' as never })).rejects.toThrow(/invalid backup/i);
    });
});
