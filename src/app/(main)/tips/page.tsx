import { Button, Card, FOCUS_RING, Icon, cx } from '@/design-kit/ui';
import { StudyHubTabs } from '@/components/shell/StudyHubTabs';
import { StudyTipsSection } from '@/components/tips/StudyTipsSection';

const NOTEBOOK_FEATURES = [
    {
        id: 'import',
        icon: 'upload_file',
        title: 'Importing Resources',
        body: 'Don\'t just read PDFs. Upload your standard books, coaching notes, and current affairs PDFs into NotebookLM. It creates a secluded "Brain" that knows exactly what you uploaded and nothing else.',
        tip: 'Tip: Upload your entire NCERT History ZIP to query across timelines.',
    },
    {
        id: 'podcast',
        icon: 'podcasts',
        title: 'Deep Dive Podcast',
        body: 'Tired of reading? Use the "Audio Overview" feature to turn complex topics like "Fiscal Policy" into an engaging 2-person podcast conversation. Listen while commuting.',
        tip: 'Tip: Great for revising "The Hindu" editorials weekly.',
    },
    {
        id: 'research',
        icon: 'search',
        title: 'Deep Research',
        body: 'Ask complex questions like "Compare the land revenue systems of Mughal and British India based on my notes." It analyzes your sources to give citations, not hallucinations.',
    },
    {
        id: 'mind-tree',
        icon: 'account_tree',
        title: 'Mind Tree Method',
        body: 'Use it to generate \'suggested questions\'. Treat these as a mind map. If you can\'t answer a suggested question, that\'s a hole in your preparation. Fill it immediately.',
    },
] as const;

const TOOLS = [
    {
        name: 'Momentum',
        kind: 'Browser Extension',
        icon: 'dashboard',
        href: 'https://momentumdash.com/',
        body: 'Replaces your new tab page with a personal dashboard featuring to-do, weather, and daily inspiration to eliminate distractions.',
    },
    {
        name: 'Forest',
        kind: 'Mobile App',
        icon: 'park',
        href: 'https://www.forestapp.cc/',
        body: 'Stay focused by planting real trees. If you leave the app to check Instagram, your tree dies. Gamified focus timer.',
    },
    {
        name: 'Notion',
        kind: 'Knowledge Base',
        icon: 'edit_note',
        href: 'https://www.notion.so/',
        body: 'The all-in-one workspace. We recommend creating a personal wiki for your "Error Logs" (mistakes made in mock tests).',
    },
] as const;

function IconTile({ icon, size = 'md' }: { icon: string; size?: 'md' | 'lg' }) {
    return (
        <span
            className={cx(
                'flex shrink-0 items-center justify-center rounded-control bg-primary/15 text-primary',
                size === 'lg' ? 'size-12' : 'size-10',
            )}
        >
            <Icon name={icon} className={size === 'lg' ? 'text-3xl' : 'text-2xl'} />
        </span>
    );
}

export default function TipsPage() {
    return (
        <div className="space-y-6">
            <StudyHubTabs className="w-full sm:w-auto" />

            <StudyTipsSection />

            <section aria-labelledby="pro-tips-heading" className="space-y-6 border-t border-border pt-6">
                <div>
                    <h2 id="pro-tips-heading" className="text-xl font-bold text-text">
                        Pro Tips &amp; Tools
                    </h2>
                    <p className="mt-1 text-base text-muted">
                        Supercharge your preparation with AI, smart tools, and the right mindset.
                    </p>
                </div>

                <Card>
                    <div className="flex items-center gap-3">
                        <IconTile icon="self_improvement" />
                        <h3 className="text-xl font-bold text-text">Mind &amp; Body: The Foundation</h3>
                    </div>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <div>
                            <h4 className="mb-1 text-base font-semibold text-text">Refresh the Mind</h4>
                            <p className="text-sm leading-6 text-muted">
                                Your brain needs downtime to consolidate memory. Spend free time away from screens: walk in nature,
                                meditate, or practice deep breathing. Rest and sleep help memory, so protect them.
                            </p>
                        </div>
                        <div>
                            <h4 className="mb-1 text-base font-semibold text-text">Train the Body</h4>
                            <p className="text-sm leading-6 text-muted">
                                Physical fitness directly impacts confidence. A strong posture and steady breath are crucial for the
                                Interview stage. 30 mins of daily exercise builds the stamina needed for 3-hour exam sit-downs.
                            </p>
                        </div>
                    </div>
                </Card>

                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                            <IconTile icon="auto_awesome" />
                            <h3 className="min-w-0 text-xl font-bold text-text">NotebookLM: Your AI Research Assistant</h3>
                        </div>
                        <Button variant="secondary" href="https://notebooklm.google/" target="_blank" rel="noopener noreferrer" icon="open_in_new">
                            Visit Website
                            <span className="sr-only"> (opens in a new tab)</span>
                        </Button>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        {NOTEBOOK_FEATURES.map((feature) => (
                            <Card key={feature.id}>
                                <h4 className="mb-2 flex items-center gap-2 text-lg font-bold text-text">
                                    <Icon name={feature.icon} className="text-2xl text-primary" />
                                    {feature.title}
                                </h4>
                                <p className="text-sm leading-6 text-muted">{feature.body}</p>
                                {'tip' in feature ? (
                                    <p className="mt-3 rounded-control border border-border bg-surface-2 p-3 text-sm text-text">
                                        {feature.tip}
                                    </p>
                                ) : null}
                            </Card>
                        ))}
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="flex items-center gap-3">
                        <IconTile icon="build" />
                        <h3 className="text-xl font-bold text-text">Productivity Toolkit</h3>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {TOOLS.map((tool) => (
                            <a
                                key={tool.name}
                                href={tool.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={cx('block rounded-card', FOCUS_RING)}
                            >
                                <Card className="h-full transition-colors hover:bg-surface-2">
                                    <div className="flex items-start gap-3">
                                        <IconTile icon={tool.icon} />
                                        <div className="min-w-0 flex-1">
                                            <h4 className="flex items-center justify-between gap-2 text-lg font-bold text-text">
                                                {tool.name}
                                                <Icon name="open_in_new" className="text-xl text-muted" />
                                            </h4>
                                            <p className="text-sm text-muted">{tool.kind}</p>
                                        </div>
                                    </div>
                                    <p className="mt-3 text-sm leading-6 text-text">{tool.body}</p>
                                    <span className="sr-only">(opens in a new tab)</span>
                                </Card>
                            </a>
                        ))}
                    </div>
                </div>

                <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h3 className="text-xl font-bold text-text">Free AI study tools</h3>
                        <p className="mt-1 text-sm text-muted">
                            A short, checked list of AI tools for studying, with the other free resources.
                        </p>
                    </div>
                    <Button href="/resources?category=ai-tools" className="w-full shrink-0 sm:w-auto">
                        See AI study tools
                    </Button>
                </Card>

                <p className="text-center text-sm text-muted">These tools are suggestions only. Check each site for its own terms and pricing.</p>
            </section>
        </div>
    );
}
