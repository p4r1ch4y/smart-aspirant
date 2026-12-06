'use client';

import React from 'react';
import AiKeySettings from '@/components/settings/AiKeySettings';
import { HomeLayoutSettings } from '@/components/settings/HomeLayoutSettings';
import { InstallAppSettings } from '@/components/settings/InstallAppSettings';
import DataBackupSettings from '@/components/settings/DataBackupSettings';
import ProfileSettings from '@/components/settings/ProfileSettings';
import { ALL_SECTIONS } from '@/components/shell/navConfig';
import { WellnessSettings } from '@/components/wellness/WellnessSettings';
import { Button, Card, Icon, ListRow } from '@/design-kit/ui';
import { ThemeToggle } from '@/design-kit/theme/ThemeToggle';
import { useTheme } from '@/design-kit/theme/useTheme';
import { setSetting } from '@/db/repo';
import { useSetting } from '@/db/hooks';
import { ACCENTS } from '@/design-kit/theme/themeCore';

export default function SettingsPage() {
    const { accent, setAccent } = useTheme();
    const showDaily = useSetting<boolean>('tips.showDaily', true) ?? true;

    return (
        <div className="max-w-4xl mx-auto space-y-10">
            <div>
                <h1 className="text-3xl font-extrabold text-text tracking-tight">Settings</h1>
                <p className="text-muted mt-2">Customize your experience and explore all features.</p>
            </div>

            <ProfileSettings />

            {/* Theme Selection */}
            <section className="bg-surface rounded-card p-6 border border-border">
                <div className="flex items-center gap-2 mb-6">
                    <span aria-hidden="true" className="material-symbols-outlined text-primary">palette</span>
                    <h3 className="text-xl font-bold text-text">Appearance</h3>
                </div>

                <div className="space-y-6">
                    <div>
                        <p className="text-sm font-medium text-muted mb-2">Colour mode</p>
                        <ThemeToggle className="w-full sm:w-auto" />
                    </div>
                    <div>
                        <p id="accent-label" className="text-sm font-medium text-muted mb-2">Accent colour</p>
                        <div role="radiogroup" aria-labelledby="accent-label" className="flex flex-wrap gap-3">
                            {ACCENTS.map((a) => (
                                <button
                                    key={a.id}
                                    type="button"
                                    role="radio"
                                    aria-checked={accent === a.id}
                                    aria-label={a.name}
                                    title={a.name}
                                    onClick={() => setAccent(a.id)}
                                    className={`flex size-11 items-center justify-center rounded-full border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${accent === a.id ? 'border-text' : 'border-transparent'}`}
                                >
                                    <span className="flex size-8 items-center justify-center rounded-full" style={{ backgroundColor: a.color }}>
                                        {accent === a.id && <span aria-hidden="true" className="material-symbols-outlined text-on-primary text-lg">check</span>}
                                    </span>
                                </button>
                            ))}
                        </div>
                        <p className="text-sm text-muted mt-2">{ACCENTS.find((a) => a.id === accent)?.name}</p>
                    </div>
                </div>
            </section>

            <AiKeySettings />

            <HomeLayoutSettings />

            <InstallAppSettings />

            <WellnessSettings />

            <section className="bg-surface rounded-card p-6 border border-border">
                <div className="flex items-center gap-2 mb-4">
                    <span aria-hidden="true" className="material-symbols-outlined text-primary">lightbulb</span>
                    <h3 className="text-xl font-bold text-text">Study techniques</h3>
                </div>
                <button
                    type="button"
                    role="switch"
                    aria-checked={showDaily}
                    onClick={() => void setSetting('tips.showDaily', !showDaily)}
                    className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl py-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                    <span className="min-w-0">
                        <span className="block text-base text-text">Daily study technique card on Today</span>
                        <span className="block text-sm text-muted">One short card a day. You can dismiss it.</span>
                    </span>
                    <span aria-hidden="true" className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${showDaily ? 'bg-primary' : 'bg-border'}`}>
                        <span className={`absolute left-0.5 top-0.5 size-6 rounded-full transition-transform ${showDaily ? 'translate-x-5 bg-on-primary' : 'translate-x-0 bg-surface'}`} />
                    </span>
                </button>
            </section>

            <DataBackupSettings />

            {/* Every page, generated from the same config as the menus so it cannot drift. */}
            <Card aria-labelledby="all-pages-heading" role="region" className="p-6 sm:p-6">
                <div className="mb-4 flex items-center gap-2">
                    <Icon name="alt_route" className="text-2xl text-primary" />
                    <h3 id="all-pages-heading" className="text-xl font-bold text-text">All pages</h3>
                </div>
                <div className="space-y-5">
                    {ALL_SECTIONS.map((section) => (
                        <div key={section.id} role="group" aria-labelledby={`pages-${section.id}`}>
                            <p id={`pages-${section.id}`} className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted">
                                {section.label}
                            </p>
                            <div className="grid grid-cols-1 gap-1 md:grid-cols-2">
                                {section.items.map((item) => (
                                    <ListRow key={item.id} href={item.href} icon={item.icon} title={item.label} subtitle={item.description} />
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </Card>

            {/* Disclaimer */}
            <Card aria-labelledby="disclaimer-heading" role="region" className="p-6 sm:p-6">
                <div className="mb-3 flex items-center gap-2">
                    <Icon name="info" className="text-2xl text-primary" />
                    <h3 id="disclaimer-heading" className="text-xl font-bold text-text">About this project</h3>
                </div>
                <p className="mb-4 text-base leading-6 text-muted">
                    Smart Aspirant is an independent hobby project. It is not made by, or connected to, any government body or exam
                    authority. All resources come from public, freely accessible sources.
                </p>
                <Button href="/disclaimer" variant="secondary" icon="article">
                    Read the full disclaimer
                </Button>
            </Card>

            {/* Version Info */}
            <div className="text-center pt-8 pb-4 border-t border-border">
                <p className="text-xs text-muted font-mono">Ver: {process.env.NEXT_PUBLIC_APP_VERSION ?? 'dev'}</p>
            </div>
        </div>
    );
}
