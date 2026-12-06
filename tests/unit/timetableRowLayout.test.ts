import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { INPUT_CLASS } from '@/components/exams/ui';
const src = readFileSync(join(process.cwd(), 'src/components/planner/TimetableSheet.tsx'), 'utf8');
// Bug (found in the planner screenshots): in the timetable proposal list the minutes box
// took INPUT_CLASS's w-full, so it stretched across the row and the topic name and date were
// crushed to one letter ("M 7 Dec"). The box needs a fixed width that cannot grow or shrink.
describe('timetable proposal row layout', () => {
    it('INPUT_CLASS is full width, so a fixed-width input must not rely on adding w-20 next to it', () => {
        expect(INPUT_CLASS).toContain('w-full');
        expect(src).not.toMatch(/\$\{INPUT_CLASS\}[^`]*\bw-20\b/);
    });
    it('the minutes box sits in a fixed, non-shrinking slot', () => {
        const row = src.slice(src.indexOf('Proposed tasks'), src.indexOf('Discard'));
        expect(row).toMatch(/className="w-20 shrink-0"[\s\S]*aria-label=\{`Minutes for/);
    });
});
