/**
 * Thin adapter over `@a2ui/web_core`. Everything else in the app imports A2UI types and
 * helpers from `@/a2ui`, never from the packages directly, so a package change (the
 * packages are 0.x) stays inside this folder.
 *
 * A session owns one MessageProcessor. Surfaces are authored locally (static payloads) and
 * every tap is reported to `onAction`; there is no agent or network involved.
 */
import { Catalog, MessageProcessor, type ComponentApi } from '@a2ui/web_core';

import { checkMessages } from './validate';

export type A2uiMessage = Record<string, unknown>;

export interface A2uiAction {
    name: string;
    surfaceId: string;
    sourceComponentId: string;
    context: Record<string, unknown>;
}

export interface A2uiSessionOptions {
    catalogs: Catalog<ComponentApi>[];
    /** Called for every user action (button tap and similar). */
    onAction?: (action: A2uiAction) => void;
    /** Called when a message is rejected (unknown component, bad property, wrong parent...). */
    onError?: (message: string) => void;
}

export interface A2uiSession {
    processor: MessageProcessor<ComponentApi>;
    /** Applies messages. Returns false and reports through `onError` if any message is rejected. */
    process(messages: readonly A2uiMessage[]): boolean;
    /** Replaces the action and error callbacks (for React effects that keep them current). */
    setHandlers(handlers: Pick<A2uiSessionOptions, 'onAction' | 'onError'>): void;
    dispose(): void;
}

export function createA2uiSession({ catalogs, ...initial }: A2uiSessionOptions): A2uiSession {
    let { onAction, onError } = initial;
    const processor = new MessageProcessor<ComponentApi>(
        catalogs,
        (action) => {
            onAction?.({
                name: action.name,
                surfaceId: action.surfaceId,
                sourceComponentId: action.sourceComponentId,
                context: action.context,
            });
        },
        { version: '1.0' },
    );
    return {
        processor,
        process(messages) {
            const refusal = checkMessages(messages, catalogs);
            if (refusal) {
                onError?.(refusal);
                return false;
            }
            try {
                processor.processMessages(messages as never);
                return true;
            } catch (e) {
                onError?.(e instanceof Error ? e.message : String(e));
                return false;
            }
        },
        setHandlers(next) {
            onAction = next.onAction;
            onError = next.onError;
        },
        dispose() {
            processor.dispose();
        },
    };
}
