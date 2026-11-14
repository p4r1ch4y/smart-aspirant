'use client';

import { Segmented, type SegmentedOption } from '@/design-kit/ui/Segmented';
import type { ThemeMode } from './themeCore';
import { useTheme } from './useTheme';

const OPTIONS: readonly SegmentedOption<ThemeMode>[] = [
    { value: 'light', label: 'Light', icon: 'light_mode' },
    { value: 'dark', label: 'Dark', icon: 'dark_mode' },
    { value: 'system', label: 'System', icon: 'contrast' },
];

export function ThemeToggle({ className }: { className?: string }) {
    const { mode, setMode } = useTheme();
    return <Segmented aria-label="Colour mode" options={OPTIONS} value={mode} onChange={setMode} className={className} />;
}
