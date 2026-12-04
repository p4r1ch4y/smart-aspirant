import { cx } from '@/design-kit/ui';

/**
 * The one place the app embeds YouTube, so every player gets the same settings:
 * - sandbox keeps the player from navigating this page; popups may leave the sandbox so
 *   "Watch on YouTube" opens a normal, working YouTube tab.
 * - referrerPolicy sends only the origin. YouTube refuses to play embeds that send no
 *   referrer at all (player error 153).
 * - Fullscreen and picture in picture are allowed; camera, microphone and location stay
 *   blocked by the site's Permissions-Policy header.
 */
export function YouTubeFrame({ src, title, className }: { src: string; title: string; className?: string }) {
    return (
        <iframe
            src={src}
            title={title}
            className={cx('h-full w-full border-0', className)}
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
        />
    );
}
