import { Suspense } from 'react';
import { VideosScreen } from '@/components/videos/VideosScreen';

export default function VideosPage() {
    return (
        <Suspense fallback={null}>
            <VideosScreen />
        </Suspense>
    );
}
