'use client';

import dynamic from 'next/dynamic';
import type { PageAction as PageActionData } from '@/a2ui/surfaces/pageAction';
import { useMounted } from '@/components/today/hooks';
import { Skeleton } from '@/components/today/Skeleton';
import type { PageActionSurfaceProps } from './PageActionSurface';

const Surface = dynamic(() => import('./PageActionSurface'), {
    ssr: false,
    loading: () => <Skeleton className="hidden h-40 sm:block" />,
});

/**
 * Main action of a feature page. Pass null while the page is still loading its data. Wrap the
 * page in `pb-24 sm:pb-0` so its end stays clear of the docked bar on phones.
 */
export function PageAction({ action, ...rest }: Omit<PageActionSurfaceProps, 'action'> & { action: PageActionData | null }) {
    const mounted = useMounted();
    if (!mounted || !action) return <Skeleton className={action?.placement === 'inline' ? 'h-40' : 'hidden h-40 sm:block'} />;
    return <Surface action={action} {...rest} />;
}
