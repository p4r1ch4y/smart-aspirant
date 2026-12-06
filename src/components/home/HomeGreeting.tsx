import { greetingFor } from '@/components/today/helpers';

const DATE_FMT: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' };

/** One line greeting and date. The page's h1; kept short so the toolkit stays above the fold. */
export function HomeGreeting({ now, name }: { now: Date; name: string }) {
    return (
        <header>
            <h1 className="text-2xl font-extrabold leading-8 text-text lg:text-3xl lg:leading-10">
                {greetingFor(now.getHours())}, {name}
            </h1>
            <p className="text-sm text-muted">{now.toLocaleDateString(undefined, DATE_FMT)}</p>
        </header>
    );
}
