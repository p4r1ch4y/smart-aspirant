'use client';

import dynamic from 'next/dynamic';

/** The renderer is loaded only on pages that show a surface, and never on the server. */
const A2uiSandbox = dynamic(() => import('./A2uiSandbox'), {
    ssr: false,
    loading: () => <p className="p-4 text-muted">Loading...</p>,
});

export function A2uiSandboxLoader() {
    return <A2uiSandbox />;
}
