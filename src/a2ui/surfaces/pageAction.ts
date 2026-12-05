/**
 * The one main action of a feature page (Videos, Saved, Study techniques, Roadmap), drawn as a
 * ContinueCard. On phones it docks above the tab bar so it is reachable without scrolling; from
 * 640 px it is the first card on the page.
 */
export interface PageAction {
    eyebrow: string;
    title: string;
    subtitle?: string;
    meta?: string;
    icon: string;
    button: string;
    /** Action name and context sent on tap. Must be one the page's dispatcher handles. */
    action: { name: string; context: Record<string, unknown> };
    /** inline keeps the card in the page on phones too (for pages that fill the screen, like Roadmap). */
    placement?: 'dock' | 'inline';
}

export function pageActionComponents(action: Pick<PageAction, 'icon' | 'action' | 'placement'>): Record<string, unknown>[] {
    const at = (path: string) => ({ '@path': path });
    return [
        {
            id: 'root',
            component: 'ContinueCard',
            placement: action.placement ?? 'dock',
            eyebrow: at('/eyebrow'),
            title: at('/title'),
            subtitle: at('/subtitle'),
            meta: at('/meta'),
            icon: action.icon,
            buttonLabel: at('/button'),
            onPress: { event: { name: action.action.name, context: action.action.context } },
        },
    ];
}

export function pageActionData(a: PageAction): Record<string, unknown> {
    return {
        eyebrow: a.eyebrow,
        title: a.title,
        ...(a.subtitle ? { subtitle: a.subtitle } : {}),
        ...(a.meta ? { meta: a.meta } : {}),
        button: a.button,
    };
}

/** Layout key: the surface is rebuilt only when the icon or action changes, not the copy. */
export function pageActionKey(a: PageAction): string {
    return JSON.stringify([a.icon, a.action, a.placement ?? 'dock']);
}
