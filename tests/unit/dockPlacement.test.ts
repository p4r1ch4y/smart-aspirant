// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ABOVE_NAV_AND_DOCK, DOCK_VAR, bottomNavFor, dockOffsetFor, setDockOffset } from '@/design-kit/ui/dock';
const src = (p: string) => readFileSync(join(process.cwd(), 'src', p), 'utf8');
describe('toast and tip placement above the docked Next-up bar', () => {
    it('publishes the dock height plus a gap, and 0px when there is no dock', () => {
        const root = document.createElement('div');
        setDockOffset(72, root);
        expect(root.style.getPropertyValue(DOCK_VAR)).toBe('80px');
        setDockOffset(0, root);
        expect(root.style.getPropertyValue(DOCK_VAR)).toBe('0px');
        expect(dockOffsetFor(-3)).toBe('0px');
    });
    it('the offset class lifts above the tab bar, the dock and the safe area', () => {
        expect(ABOVE_NAV_AND_DOCK).toContain('var(--bottom-nav-h,0px)');
        expect(ABOVE_NAV_AND_DOCK).toContain('var(--dock-h,0px)');
        expect(ABOVE_NAV_AND_DOCK).toContain('safe-area-inset-bottom');
    });
    it('the shell publishes the tab bar height on the root, because the toast container sits above the shell (phone toasts used to cover the tab bar)', () => {
        expect(bottomNavFor(false)).toBe('3.5rem');
        expect(bottomNavFor(true)).toBe('0px');
        expect(src('components/shell/AppShell.tsx')).toContain('usePublishBottomNav()');
        expect(src('app/layout.tsx')).toMatch(/<ToastProvider>[\s\S]*<\/ToastProvider>/);
    });
    it('toasts, the tip card and the dock all use it', () => {
        expect(src('design-kit/ui/Toast.tsx')).toContain('ABOVE_NAV_AND_DOCK');
        expect(src('components/wellness/WellnessHost.tsx')).toContain('ABOVE_NAV_AND_DOCK');
        const catalog = src('a2ui/catalog/components.tsx');
        expect(catalog).toContain('useDockOffset(ref)');
        expect(catalog).toContain('data-dock="continue"');
    });
});
