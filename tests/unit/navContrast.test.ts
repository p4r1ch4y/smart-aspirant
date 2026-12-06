import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Regression (planner rebuild FEAT-004 axe run, 2026-12-06): text-primary on bg-primary/15 measured
// 4.11:1 (light) and 4.39:1 (dark), below WCAG AA 4.5:1, on the active nav item and the exam chip.
const FILES = ['src/components/shell/SideNav.tsx', 'src/components/shell/NavRail.tsx', 'src/components/shell/ExamSwitcher.tsx'];

describe('nav active-state contrast', () => {
    it.each(FILES)('%s does not put text-primary on bg-primary/15', (file) => {
        const src = readFileSync(join(process.cwd(), file), 'utf8');
        const classStrings = src.match(/'[^']*'|"[^"]*"/g) ?? [];
        const bad = classStrings.filter(s => s.includes('bg-primary/15') && /\btext-primary\b/.test(s));
        expect(bad).toEqual([]);
    });
});
