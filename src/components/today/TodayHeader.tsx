import { Button } from '@/design-kit/ui';
import { greetingFor } from './helpers';

const DATE_FMT: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };

export function TodayHeader({ now, name }: { now: Date; name: string }) {
    return (
        <header className="flex flex-col gap-3">
            <div>
                <h1 className="text-[28px] font-extrabold leading-[34px] text-text lg:text-4xl lg:leading-[42px]">
                    {greetingFor(now.getHours())}, {name}
                </h1>
                <p className="mt-1 text-base text-muted">{now.toLocaleDateString(undefined, DATE_FMT)}</p>
                <p className="text-sm text-muted">Your data stays on this device.</p>
            </div>
            <div className="flex flex-wrap gap-2">
                <Button href="/tracker" variant="secondary" icon="timer">Log study time</Button>
                <Button href="/exams" variant="secondary" icon="add">Add exam</Button>
            </div>
        </header>
    );
}
