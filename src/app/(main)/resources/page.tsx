'use client';

import { Suspense } from 'react';
import { ResourcesBrowser } from '@/components/resources/catalog/ResourcesBrowser';

export default function ResourcesPage() {
    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-3xl font-extrabold lg:text-4xl">Resources</h1>
                <p className="mt-1 text-base text-muted">
                    Free, checked study links. We only link out; each opens in a new tab.
                </p>
            </div>
            <Suspense fallback={null}>
                <ResourcesBrowser />
            </Suspense>
        </div>
    );
}
