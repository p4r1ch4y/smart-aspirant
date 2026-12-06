import { APP_CATALOG_ID } from './catalogs';
import type { A2uiMessage } from './session';

export const SANDBOX_SURFACE_ID = 'sandbox';
export const GALLERY_SURFACE_ID = 'gallery';

/** Static A2UI v1.0 payload used by the /design/a2ui sandbox page and the spike tests. */
export function sandboxMessages(): A2uiMessage[] {
    return [
        { version: '1.0', createSurface: { surfaceId: SANDBOX_SURFACE_ID, catalogId: APP_CATALOG_ID } },
        {
            version: '1.0',
            updateComponents: {
                surfaceId: SANDBOX_SURFACE_ID,
                components: [
                    { id: 'root', component: 'Card', child: 'col' },
                    { id: 'col', component: 'Column', children: ['title', 'body', 'go_btn'] },
                    { id: 'title', component: 'Text', text: { '@path': '/title' } },
                    { id: 'body', component: 'Text', text: { '@path': '/body' } },
                    { id: 'go_label', component: 'Text', text: 'Start 25 minute focus' },
                    {
                        id: 'go_btn',
                        component: 'Button',
                        child: 'go_label',
                        variant: 'primary',
                        action: { event: { name: 'startFocus', context: { minutes: 25 } } },
                    },
                ],
            },
        },
        {
            version: '1.0',
            updateDataModel: {
                surfaceId: SANDBOX_SURFACE_ID,
                path: '/',
                value: { title: 'A2UI is rendering', body: 'This surface is a static payload. No AI and no network.' },
            },
        },
    ];
}

const ev = (name: string, context: Record<string, unknown> = {}) => ({ event: { name, context } });

/**
 * Every aspirant catalog component with sample data. `withData: false` leaves the data model
 * empty so the gallery can show the skeleton states.
 */
export function galleryMessages(withData = true): A2uiMessage[] {
    const messages: A2uiMessage[] = [
        { version: '1.0', createSurface: { surfaceId: GALLERY_SURFACE_ID, catalogId: APP_CATALOG_ID } },
        {
            version: '1.0',
            updateComponents: {
                surfaceId: GALLERY_SURFACE_ID,
                components: [
                    { id: 'root', component: 'Stack', gap: 'lg', children: ['continue', 'tools_head', 'tools', 'stats', 'res_head', 'resources'] },
                    {
                        id: 'continue',
                        component: 'ContinueCard',
                        eyebrow: { '@path': '/next/eyebrow' },
                        title: { '@path': '/next/title' },
                        subtitle: { '@path': '/next/subtitle' },
                        meta: { '@path': '/next/meta' },
                        icon: 'event_repeat',
                        buttonLabel: { '@path': '/next/button' },
                        onPress: ev('startFocus', { minutes: 25 }),
                    },
                    { id: 'tools_head', component: 'SectionHeader', title: 'Your toolkit', actionLabel: 'See all', onAction: ev('navigate', { href: '/explore' }) },
                    { id: 'tools', component: 'TileGrid', size: 'sm', children: ['t1', 't2', 't3', 't4'] },
                    { id: 't1', component: 'FeatureTile', title: 'Study techniques', description: 'Active recall, spacing, Pomodoro', icon: 'lightbulb', tone: 'warning', onPress: ev('navigate', { href: '/study-techniques' }) },
                    { id: 't2', component: 'FeatureTile', title: 'Videos', description: 'Talks and your courses', icon: 'smart_display', tone: 'primary', onPress: ev('navigate', { href: '/videos' }) },
                    { id: 't3', component: 'FeatureTile', title: 'Roadmap', description: 'The syllabus as a map', icon: 'map', tone: 'success', onPress: ev('navigate', { href: '/roadmap' }) },
                    { id: 't4', component: 'FeatureTile', title: 'Saved', description: 'Pinned links and notes', icon: 'bookmarks', tone: 'neutral', badge: { '@path': '/savedCount' }, onPress: ev('navigate', { href: '/library' }) },
                    { id: 'stats', component: 'Stack', direction: 'row', gap: 'sm', children: ['s1', 's2', 's3'] },
                    { id: 's1', component: 'StatChip', label: 'Studied today', value: { '@path': '/stats/today' }, icon: 'schedule', tone: 'primary' },
                    { id: 's2', component: 'StatChip', label: 'Day streak', value: { '@path': '/stats/streak' }, icon: 'local_fire_department', tone: 'warning' },
                    { id: 's3', component: 'StatChip', label: 'Prelims', value: { '@path': '/stats/days' }, icon: 'event', tone: 'success' },
                    { id: 'res_head', component: 'SectionHeader', title: 'Pinned resources', description: 'One tap to open' },
                    { id: 'resources', component: 'Stack', gap: 'sm', children: ['r1', 'r2'] },
                    {
                        id: 'r1', component: 'ResourceTile', title: 'NCERT textbooks', subtitle: 'ncert.nic.in', icon: 'menu_book',
                        pinned: { '@path': '/pins/ncert' }, onPress: ev('openUrl', { url: 'https://ncert.nic.in/textbook.php' }), onTogglePin: ev('togglePin', { id: 'ncert' }),
                    },
                    {
                        id: 'r2', component: 'ResourceTile', title: 'PIB press releases', subtitle: 'pib.gov.in', icon: 'newspaper',
                        pinned: { '@path': '/pins/pib' }, onPress: ev('openUrl', { url: 'https://pib.gov.in/' }), onTogglePin: ev('togglePin', { id: 'pib' }),
                    },
                ],
            },
        },
    ];
    if (withData) {
        messages.push({
            version: '1.0',
            updateDataModel: {
                surfaceId: GALLERY_SURFACE_ID,
                path: '/',
                value: {
                    next: { eyebrow: 'Spaced review due', title: 'Fundamental Rights', subtitle: 'UPSC CSE - Polity', meta: '25 min', button: 'Start 25m review' },
                    savedCount: '4',
                    stats: { today: '1h 20m', streak: '6', days: '172 days' },
                    pins: { ncert: true, pib: false },
                },
            },
        });
    }
    return messages;
}
