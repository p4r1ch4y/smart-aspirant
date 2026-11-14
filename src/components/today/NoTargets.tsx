import { Button, Card, Icon } from '@/design-kit/ui';

export function NoTargets() {
    return (
        <Card className="flex flex-col items-center gap-3 py-8 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-surface-2 text-primary">
                <Icon name="flag" className="text-3xl" />
            </span>
            <h2 className="text-xl font-bold text-text">Which exams are you preparing for?</h2>
            <p className="max-w-sm text-base text-muted">
                Pick one or more exams to see countdowns, syllabus progress and a plan built around them.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
                <Button href="/welcome" size="lg" icon="rocket_launch">Choose my exams</Button>
                <Button href="/exams" size="lg" variant="secondary">Browse all exams</Button>
            </div>
        </Card>
    );
}
