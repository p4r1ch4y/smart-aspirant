import { Card, FOCUS_RING, Icon, cx } from '@/design-kit/ui';

const SUMMARY = [
    'Smart Aspirant is an independent hobby project. It is not affiliated with, endorsed by, or run by any government body or exam-conducting authority.',
    'It is not an official source. Always check exam dates, eligibility and notices on the official exam portals.',
    'All resources come from public, freely available sources. Linked sites have their own privacy policies.',
    'Your study data stays on your device. Anonymous page-view analytics may be collected by the hosting platform.',
];

interface Section {
    id: string;
    title: string;
    icon: string;
    intro?: string;
    items?: readonly string[];
    outro?: string;
    strongOutro?: boolean;
}

const SECTIONS: readonly Section[] = [
    {
        id: 'about',
        title: 'About this project',
        icon: 'info',
        intro: 'Smart Aspirant is an independent hobby project created for educational purposes. It is entirely independent and is not affiliated with, endorsed by, associated with, or related to any government body, official organization, or exam-conducting authority including but not limited to the Union Public Service Commission (UPSC), state civil services boards, or any other government institution.',
    },
    {
        id: 'sources',
        title: 'Resource sources',
        icon: 'library_books',
        intro: 'All study resources, tools, links, and recommendations provided on Smart Aspirant are sourced from:',
        items: [
            'Publicly available websites and platforms',
            'Freely accessible educational materials',
            'Resources licensed under creative commons or similar free licenses',
            'Official government websites and publications available to the public',
            'Community-contributed educational content',
        ],
        outro: 'Users are responsible for verifying that they have the right to access and use any external resources through this platform.',
    },
    {
        id: 'official',
        title: 'Not an official resource',
        icon: 'gavel',
        intro: 'This project is not:',
        items: [
            'Affiliated with any government exam conducting body',
            'An official study guide or resource for any competitive exam',
            'Authorized to provide official exam dates, eligibility criteria, or updates',
            'Responsible for exam notifications or official changes',
            'A substitute for official exam portals or government notifications',
        ],
        outro: 'Always consult official government websites and exam portals for accurate, authoritative information.',
        strongOutro: true,
    },
    {
        id: 'use',
        title: 'How to use this project',
        icon: 'check_circle',
        intro: 'Smart Aspirant is intended as:',
        items: [
            'A personal study organization tool',
            'A repository of publicly available learning resources',
            'A collection of study techniques and habits you can try',
            'A supplement to official exam guides and resources',
            'A community project for exam aspirants',
        ],
    },
    {
        id: 'privacy',
        title: 'Data and privacy',
        icon: 'lock',
        intro: 'This project is designed to keep your study data on your device. However:',
        items: [
            'Anonymous page-view analytics may be collected by the hosting platform.',
            'If you sign in to use optional cloud sync, your study data is also sent to that sync service.',
            'AI features are optional and use your own API key, which stays in this browser. What you send to them goes to the AI provider.',
            'External links may track your activity according to their own privacy policies. Review the policies of any resource you open.',
            'Do not share sensitive personal information on this platform.',
            'Your exam credentials should never be stored here.',
        ],
    },
    {
        id: 'warranty',
        title: 'Limitations and no warranty',
        icon: 'warning',
        intro: 'This project is provided on an "as is" basis. We provide no warranty, express or implied, regarding:',
        items: [
            'Accuracy of study techniques or resources',
            'Completeness of exam information',
            'Reliability of external links',
            'Timeliness of exam notifications or updates',
            'Your exam success or performance',
        ],
        outro: 'Users are solely responsible for verifying all information and making their own decisions.',
    },
    {
        id: 'responsibility',
        title: 'Your responsibility',
        icon: 'task_alt',
        intro: 'By using Smart Aspirant, you acknowledge that:',
        items: [
            'You will verify exam eligibility on official portals before appearing for exams',
            'You will follow official exam guidelines and regulations',
            'You will not share this application for any illegal purposes',
            'You accept the terms and use this tool at your own risk',
            'You understand this is a volunteer-maintained hobby project',
        ],
    },
];

function SectionTitle({ icon, children }: { icon: string; children: string }) {
    return (
        <div className="mb-3 flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary/15 text-primary">
                <Icon name={icon} className="text-2xl" />
            </span>
            <h2 className="min-w-0 text-xl font-bold text-text">{children}</h2>
        </div>
    );
}

export default function DisclaimerPage() {
    return (
        <div className="space-y-6">
            <header>
                <h1 className="text-2xl font-bold text-text sm:text-3xl">Disclaimer and important information</h1>
                <p className="mt-1 text-base text-muted">Please read this before using Smart Aspirant.</p>
            </header>

            <Card>
                <SectionTitle icon="summarize">In short</SectionTitle>
                <ul className="space-y-3">
                    {SUMMARY.map((point) => (
                        <li key={point} className="flex items-start gap-3 text-base leading-6 text-text">
                            <Icon name="check_circle" className="mt-0.5 text-xl text-primary" />
                            <span className="min-w-0">{point}</span>
                        </li>
                    ))}
                </ul>
            </Card>

            <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
                {SECTIONS.map((section) => (
                    <Card key={section.id}>
                        <SectionTitle icon={section.icon}>{section.title}</SectionTitle>
                        {section.intro ? <p className="text-base leading-6 text-text">{section.intro}</p> : null}
                        {section.items ? (
                            <ul className="mt-3 list-disc space-y-2 pl-5 text-base leading-6 text-text">
                                {section.items.map((item) => (
                                    <li key={item}>{item}</li>
                                ))}
                            </ul>
                        ) : null}
                        {section.outro ? (
                            <p className={cx('mt-3 text-base leading-6 text-text', section.strongOutro && 'font-semibold')}>
                                {section.outro}
                            </p>
                        ) : null}
                    </Card>
                ))}
            </div>

            <Card>
                <SectionTitle icon="volunteer_activism">Open source credits</SectionTitle>
                <p className="text-base leading-6 text-text">
                    The roadmap canvas is built with React Flow (xyflow), which is released under the MIT license. Thank you to its
                    authors and contributors.
                </p>
                <a
                    href="https://reactflow.dev"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cx('mt-2 inline-flex min-h-11 items-center rounded-sm font-semibold text-primary underline underline-offset-2', FOCUS_RING)}
                >
                    reactflow.dev
                    <span className="sr-only"> (opens in a new tab)</span>
                </a>
            </Card>
        </div>
    );
}
