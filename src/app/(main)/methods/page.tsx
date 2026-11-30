import { Button, Card, Icon } from '@/design-kit/ui';
import { StudyHubTabs } from '@/components/shell/StudyHubTabs';

const METHODS: Array<{
    id: string;
    title: string;
    icon: string;
    description: string;
    steps: string[];
    action?: { label: string; href: string; icon: string };
}> = [
    {
        id: 'pomodoro',
        title: 'Pomodoro Technique',
        icon: 'timer',
        description: 'A time management method that uses a timer to break work into intervals, traditionally 25 minutes in length, separated by short breaks.',
        steps: [
            'Pick a task.',
            'Set a 25-minute timer.',
            'Work on your task until the time is up.',
            'Take a 5 minute break.',
            'Every 4 pomodoros, take a longer 15-30 minute break.'
        ],
        action: { label: 'Start 25 min Pomodoro', href: '/tracker?preset=25', icon: 'play_arrow' }
    },
    {
        id: 'feynman',
        title: 'Feynman Technique',
        icon: 'psychology',
        description: 'A mental model to break down complex concepts and explain them in simple terms to ensure deep understanding.',
        steps: [
            'Choose a concept you want to learn.',
            'Explain it to a 12-year-old.',
            'Refine your explanation and simplify.',
            'Review and fill in the gaps.'
        ]
    },
    {
        id: 'active-recall',
        title: 'Active Recall',
        icon: 'quiz',
        description: 'A principle of efficient learning which claims the need to actively stimulate memory during the learning process.',
        steps: [
            'Study a topic.',
            'Close the book.',
            'Write down or say everything you remember.',
            'Check what you missed and review.'
        ]
    },
    {
        id: 'spaced-repetition',
        title: 'Spaced Repetition',
        icon: 'calendar_month',
        description: 'A learning technique that incorporates increasing intervals of time between subsequent review of previously learned material.',
        steps: [
            'Learn new material.',
            'Review after 1 day.',
            'Review after 3 days.',
            'Review after 1 week.',
            'Review after 1 month.'
        ],
        action: { label: 'Check due revisions', href: '/syllabus', icon: 'event_repeat' }
    },
    {
        id: 'lozanov',
        title: 'Lozanov Method (Suggestopedia)',
        icon: 'music_note',
        description: 'A relaxed-learning approach developed by Bulgarian educator Georgi Lozanov: a calm setting, soft music and positive framing to lower stress while you review. Results vary between learners, so treat it as a way to review, not a shortcut.',
        steps: [
            'Settle into a quiet, comfortable spot.',
            'Play calm instrumental music at low volume.',
            'Read through your notes once, slowly and expressively.',
            'Read them again in a relaxed way, without stopping to memorise.',
            'Close with a short recap of what you now know.'
        ]
    },
    {
        id: 'pareto',
        title: 'Pareto Principle (80/20)',
        icon: 'trending_up',
        description: 'Put your best hours into the topics that carry the most marks. Use the official syllabus and previous year papers to see what is asked most often.',
        steps: [
            'List the topics in your exam syllabus.',
            'Mark the ones that appear most often in previous papers.',
            'Study those first, in your freshest hours.',
            'Cover the rest in shorter revision blocks.'
        ],
        action: { label: 'Review syllabus topics', href: '/syllabus', icon: 'menu_book' }
    },
    {
        id: '20-20-20',
        title: '20-20-20 Eye Rule',
        icon: 'visibility',
        description: 'A common eye-care guideline for long screen sessions. Smart Aspirant can remind you gently; you can change this in Settings under Study wellness.',
        steps: [
            'Every 20 minutes of screen time, pause.',
            'Look at something about 20 feet (6 metres) away.',
            'Keep looking for at least 20 seconds.',
            'Blink fully a few times, then carry on.'
        ],
        action: { label: 'Configure eye breaks', href: '/settings#wellness', icon: 'tune' }
    }
];

export default function MethodsPage() {
    return (
        <div className="space-y-6">
            <StudyHubTabs className="w-full sm:w-auto" />

            <header>
                <h1 className="text-2xl font-bold text-text sm:text-3xl">Smart learning methods</h1>
                <p className="mt-1 text-base text-muted">
                    Study techniques to help you retain more and make the most of your time.
                </p>
            </header>

            <ul className="grid gap-4 sm:grid-cols-2">
                {METHODS.map((method) => (
                    <li key={method.id} className="min-w-0">
                        <Card id={method.id} className="h-full scroll-mt-20">
                            <div className="flex items-center gap-3">
                                <span className="flex size-12 shrink-0 items-center justify-center rounded-control bg-primary/15 text-primary">
                                    <Icon name={method.icon} className="text-2xl" />
                                </span>
                                <h2 className="min-w-0 text-xl font-bold text-text">{method.title}</h2>
                            </div>
                            <p className="mt-3 text-sm leading-6 text-muted">{method.description}</p>

                            <div className="mt-4 rounded-control bg-surface-2 p-4">
                                <h3 className="mb-2 text-sm font-semibold text-text">How to use</h3>
                                <ol className="list-decimal space-y-2 pl-5 text-sm leading-6 text-text">
                                    {method.steps.map((step) => (
                                        <li key={step}>{step}</li>
                                    ))}
                                </ol>
                            </div>
                            {method.action ? (
                                <div className="mt-4">
                                    <Button href={method.action.href} variant="secondary" icon={method.action.icon}>
                                        {method.action.label}
                                    </Button>
                                </div>
                            ) : null}
                        </Card>
                    </li>
                ))}
            </ul>

            <Card className="space-y-3 text-center">
                <h2 className="text-xl font-bold text-text">Ready to apply these?</h2>
                <p className="mx-auto max-w-lg text-base text-muted">
                    Go to Focus to start a timed study session, for example with the Pomodoro technique or an Active Recall round.
                </p>
                <Button href="/tracker" size="lg" icon="rocket_launch">
                    Open Focus
                </Button>
            </Card>
        </div>
    );
}
