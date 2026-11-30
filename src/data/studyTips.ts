export interface StudyTip {
    id: string;
    number: number;
    title: string;
    shortDescription: string;
    fullDescription: string;
    category: 'mindset' | 'strategy' | 'execution' | 'wellbeing';
    benefits: string[];
    implementation: string[];
    antiPattern: string;
    example: string;
    difficulty: 'beginner' | 'intermediate' | 'advanced';
}

export const STUDY_TIPS: StudyTip[] = [
    {
        id: 'lower-the-bar',
        number: 1,
        title: 'Lower the bar for starting',
        shortDescription: '"Do one question badly" gets you further than waiting to feel ready for a perfect study session.',
        fullDescription:
            'Perfectionism kills momentum. The hardest part of studying is starting. By lowering your expectations for the first attempt, you eliminate the psychological friction that prevents you from beginning. A rough start beats waiting indefinitely for ideal conditions.',
        category: 'mindset',
        benefits: [
            'Reduces procrastination by eliminating perfectionism barriers',
            'Builds momentum through early progress',
            'Creates imperfect practice that teaches you more than no practice',
        ],
        implementation: [
            'Set a timer for just 10 minutes and commit only to starting',
            'Tell yourself "rough draft" before beginning any task',
            'Celebrate doing something badly over doing nothing perfectly',
            'Write down your first attempt before reviewing resources',
        ],
        antiPattern:
            'Waiting for the perfect mood, perfect time, perfect coffee, or perfect environment to study. This leads to endless preparation without actual work.',
        example:
            'Instead of waiting to feel ready for a 2-hour Economics study session, spend 15 minutes answering one question from a previous paper. The act of beginning typically leads to continuing.',
        difficulty: 'beginner',
    },
    {
        id: 'skip-comfort-topics',
        number: 2,
        title: 'Stop studying what already makes you feel smart',
        shortDescription: 'The topic you keep skipping probably needs that extra hour more.',
        fullDescription:
            'We naturally gravitate toward subjects we find easy because they feel rewarding. But this creates a false confidence and wastes study time. Your weaker topics need the most attention, not your strengths.',
        category: 'strategy',
        benefits: [
            'Identifies and closes knowledge gaps systematically',
            'Prevents overconfidence in strong areas',
            'Ensures balanced preparation across all topics',
        ],
        implementation: [
            'List all topics and rate them 1-5 by comfort level',
            'Schedule your 1-2 rated topics during peak energy hours',
            'Use spaced repetition with shorter intervals for weak topics and longer intervals for strong ones',
            'Track time spent per topic; aim for inverse ratio to comfort',
        ],
        antiPattern:
            'Repeatedly studying chapters you already understand while avoiding difficult topics. This creates the illusion of progress without actual learning.',
        example:
            'If you love Indian History but struggle with International Relations, dedicate 60% of your time to IR and only 20% to history. The extra time investment in weak areas compounds knowledge.',
        difficulty: 'beginner',
    },
    {
        id: 'practice-test-humility',
        number: 3,
        title: 'Let the practice test humble you',
        shortDescription: 'Finding out what you don\'t know is the whole point. Check your notes after you try.',
        fullDescription:
            'Practice tests are diagnostic tools, not confidence boosters. The moment you check the answer during the test, you lose the diagnostic value. Take the test first to expose gaps, then study the solutions.',
        category: 'execution',
        benefits: [
            'Identifies specific knowledge gaps accurately',
            'Builds test-taking stamina and time management',
            'Creates active memory recall rather than passive recognition',
        ],
        implementation: [
            'Complete the entire practice test before checking answers',
            'Spend equal time understanding why you got questions wrong',
            'Create a personal "error log" of mistakes by category',
            'Retake the same test after one month to track improvement',
        ],
        antiPattern:
            'Checking answers immediately while taking the test, or skipping practice tests altogether and only reading theory.',
        example:
            'Take a full-length mock exam under timed conditions without peeking at answers. Only after completing all questions should you review. The wrong answers reveal what your exam will test, so prioritize those gaps.',
        difficulty: 'intermediate',
    },
    {
        id: 'convert-highlights',
        number: 4,
        title: 'A highlighted page doesn\'t owe you a good grade',
        shortDescription: 'Turn the heading into a question. Close the book. Answer it.',
        fullDescription:
            'Highlighting creates a false sense of learning. Active recall (forcing yourself to retrieve information from memory) is what actually builds knowledge. Transform passive reading into active retrieval practice.',
        category: 'execution',
        benefits: [
            'Converts passive reading into active recall practice',
            'Improves long-term retention through spaced repetition',
            'Reveals knowledge gaps immediately while studying',
        ],
        implementation: [
            'Read a section, then close the book and write what you remember',
            'Convert every heading into a question before reading',
            'Answer the question from memory before checking the text',
            'Use flashcards or Anki with these question-answer pairs',
        ],
        antiPattern:
            'Highlighting colored markers over text while reading, then reviewing highlighted text multiple times expecting it to stick.',
        example:
            'Instead of highlighting "The impact of the Green Revolution," ask yourself: "What were the economic, social, and environmental consequences of the Green Revolution?" Close the book and answer in detail. This forces your brain to work.',
        difficulty: 'beginner',
    },
    {
        id: 'read-rubric-first',
        number: 5,
        title: 'Read the rubric before doing the most',
        shortDescription: 'Find out what actually earns marks before spending two hours on something nobody asked for.',
        fullDescription:
            'Many exam answers fail because they address the wrong criteria. Reading the rubric or question carefully before preparing saves wasted effort and ensures your answer aligns with what examiners actually value.',
        category: 'strategy',
        benefits: [
            'Saves time by preventing irrelevant preparation',
            'Ensures answers match examiner expectations',
            'Builds better answer structure from the start',
        ],
        implementation: [
            'Before writing any answer, read the question rubric 3 times',
            'Underline the key requirements and word limits',
            'Outline your answer against the rubric criteria',
            'Self-evaluate your practice answers using the same rubric',
        ],
        antiPattern:
            'Starting to write immediately without understanding what the question actually demands. Many answers score poorly because they answer the wrong question perfectly.',
        example:
            'A question asks: "In 250 words, explain the causes of the partition." You spend 2 hours writing about consequences instead. Reading the rubric first saves that time and ensures your answer addresses causation, not aftermath.',
        difficulty: 'beginner',
    },
    {
        id: 'analyze-not-blame',
        number: 6,
        title: 'Stop calling every mistake "careless"',
        shortDescription: 'Find the exact step that went wrong. "Be more careful" isn\'t much of a strategy.',
        fullDescription:
            'Labeling errors as "careless" prevents learning. Every mistake has a root cause: conceptual misunderstanding, misread the question, calculation error, or time pressure. Identifying the true cause lets you fix it systematically.',
        category: 'mindset',
        benefits: [
            'Converts blame into actionable improvement',
            'Prevents repeated mistakes in future attempts',
            'Builds systematic error analysis skills',
        ],
        implementation: [
            'Create an error log categorizing mistakes: concept, calculation, reading, time-pressure',
            'For each error, ask: "What specifically went wrong?"',
            'Design one targeted practice for each error type',
            'Track if that specific mistake happens again',
        ],
        antiPattern:
            'Dismissing errors as careless and moving on without understanding the root cause. The same mistakes are likely to repeat on the final exam.',
        example:
            'You got a history date wrong. Don\'t just say "I was careless." Diagnose: Was it a concept gap (you didn\'t know the date), or a retrieval gap (you knew it but forgot under pressure)? Each needs different study methods.',
        difficulty: 'intermediate',
    },
    {
        id: 'flashcard-discipline',
        number: 7,
        title: 'Make the flashcards less forgiving',
        shortDescription: 'One fact per card. Say the answer before flipping. "I basically knew that" doesn\'t count.',
        fullDescription:
            'Loose flashcards and generous self-grading destroy recall ability. One fact per card forces precision. Speaking the answer aloud before checking ensures you actually remembered it, not that it looked vaguely familiar.',
        category: 'execution',
        benefits: [
            'Forces precise, retrievable knowledge instead of vague familiarity',
            'Improves speaking fluency for interview preparation',
            'Creates accurate spaced repetition intervals',
        ],
        implementation: [
            'Write exactly one fact or question per flashcard',
            'Say your answer aloud before flipping (improves retrieval)',
            'Only mark correct if you said it completely, not "basically"',
            'Use Anki or similar with strict grading settings',
        ],
        antiPattern:
            'Making flashcards with entire paragraphs, or marking yourself correct if the answer seemed familiar even though you couldn\'t say it accurately.',
        example:
            'Bad: "Explain the causes of World War 1". Good: "Who was Gavrilo Princip and why was he significant?". The specific question forces a specific answer you can practice saying aloud.',
        difficulty: 'intermediate',
    },
    {
        id: 'ugly-deadline',
        number: 8,
        title: 'Give the assignment a deadline for being ugly',
        shortDescription: 'Get a rough version down while there\'s still time to make it good.',
        fullDescription:
            'Perfectionism wastes the buffer time you need for editing. Set a deadline for a rough, complete draft. Only then refine it. This separates thinking from editing and prevents endless revision.',
        category: 'execution',
        benefits: [
            'Ensures complete drafts before polishing begins',
            'Builds writing stamina and idea generation',
            'Creates time for meaningful revision instead of endless tweaking',
        ],
        implementation: [
            'For any answer, set a timer for first draft (without editing)',
            'Write the complete rough version without backspacing',
            'Only after finishing, review and improve quality',
            'Keep original rough version to compare progress',
        ],
        antiPattern:
            'Perfecting the first few paragraphs endlessly, leaving no time to write the rest. This creates partially polished, incomplete answers.',
        example:
            'An essay is due in 2 hours. Spend first 60 minutes writing a rough, complete essay. Spend the next 60 minutes improving clarity, grammar, and examples. This beats spending 2 hours perfecting the introduction.',
        difficulty: 'beginner',
    },
    {
        id: 'realistic-energy',
        number: 9,
        title: 'Stop making plans for a version of yourself who never gets tired',
        shortDescription: 'Leave room for breaks, delays, and the chapter that takes twice as long as expected.',
        fullDescription:
            'Unrealistic study plans tend to collapse. When your plan expects 10 hours of focused work but you realistically only have 6-7, you\'ll feel like a failure. Build in buffer time, breaks, and flexibility.',
        category: 'wellbeing',
        benefits: [
            'Creates sustainable study routines you actually follow',
            'Reduces stress from unrealistic expectations',
            'Improves consistency by preventing burnout',
        ],
        implementation: [
            'Track realistic study hours you actually achieve for one week',
            'Plan for 70% of that capacity, not 100%',
            'Include 10-minute breaks for every 45-50 minutes of work',
            'Add 25% buffer time to every deadline',
        ],
        antiPattern:
            'Planning 12-hour study days when you\'ve never done it, expecting constant high energy, or scheduling back-to-back sessions without breaks.',
        example:
            'If you typically study 4 focused hours per day, plan for 3 hours in your schedule. Use the extra hours for unexpected delays, deeper dives, or rest. You\'ll hit your goals without exhaustion.',
        difficulty: 'beginner',
    },
    {
        id: 'burnout-awareness',
        number: 10,
        title: 'Being exhausted isn\'t extra credit',
        shortDescription: 'Set a stopping time. There will always be one more thing to review.',
        fullDescription:
            'Exhaustion damages memory formation and decision-making. More hours does not mean better learning. Quality study requires adequate rest. Set a stopping time and honor it, even if you feel unfinished.',
        category: 'wellbeing',
        benefits: [
            'Improves memory consolidation through adequate sleep',
            'Prevents burnout and maintains long-term motivation',
            'Enhances next day\'s study quality significantly',
        ],
        implementation: [
            'Set a daily study end time and treat it as non-negotiable',
            'Aim for 7-8 hours of sleep every night',
            'If tired, rest or take a walk instead of forcing more study',
            'Track sleep hours and test performance correlation',
        ],
        antiPattern:
            'Studying late into the night because you feel behind, sacrificing sleep. This reduces next day productivity and long-term knowledge retention.',
        example:
            'You finish at 10 PM as planned, even though there\'s more to review. Your 7-hour sleep strengthens memories better than 2 more hours of tired studying would. The rested 6 AM study session is worth more than exhausted midnight cramming.',
        difficulty: 'beginner',
    },
];

export function getTipById(id: string): StudyTip | undefined {
    return STUDY_TIPS.find((tip) => tip.id === id);
}

export function getTipsByCategory(category: StudyTip['category']): StudyTip[] {
    return STUDY_TIPS.filter((tip) => tip.category === category);
}

export function getTipsByDifficulty(difficulty: StudyTip['difficulty']): StudyTip[] {
    return STUDY_TIPS.filter((tip) => tip.difficulty === difficulty);
}

export const CATEGORY_ORDER: readonly StudyTip['category'][] = ['mindset', 'strategy', 'execution', 'wellbeing'];

export const CATEGORY_LABELS: Record<StudyTip['category'], string> = {
    mindset: 'Mindset',
    strategy: 'Strategy',
    execution: 'Execution',
    wellbeing: 'Wellbeing',
};

export const CATEGORY_ICONS: Record<StudyTip['category'], string> = {
    mindset: 'psychology',
    strategy: 'track_changes',
    execution: 'build_circle',
    wellbeing: 'self_improvement',
};

/** Background tint for the category icon tile. The icon and label carry the meaning, not the colour. */
export const CATEGORY_TINT: Record<StudyTip['category'], string> = {
    mindset: 'bg-primary/15',
    strategy: 'bg-surface-2',
    execution: 'bg-success/15',
    wellbeing: 'bg-warning/15',
};

export const DIFFICULTY_ORDER: readonly StudyTip['difficulty'][] = ['beginner', 'intermediate', 'advanced'];

export const DIFFICULTY_LABELS: Record<StudyTip['difficulty'], string> = {
    beginner: 'Beginner',
    intermediate: 'Intermediate',
    advanced: 'Advanced',
};

export const DIFFICULTY_ICONS: Record<StudyTip['difficulty'], string> = {
    beginner: 'signal_cellular_alt_1_bar',
    intermediate: 'signal_cellular_alt_2_bar',
    advanced: 'signal_cellular_alt',
};
