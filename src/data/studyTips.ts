export interface StudyTip {
  id: string;
  title: string;
  summary: string;
  fullContent: string;
  category: 'mindset' | 'strategy' | 'execution' | 'wellbeing';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  benefits: string[];
  implementationGuide: string;
  checklist: string[];
  estimatedTimeToMastery: number;
  source: string;
  relatedFeatures: string[];
  /** Optional shortcut shown on the technique's page, e.g. to the setting it relies on. */
  action?: { label: string; href: string; icon: string };
  examRelevance: string;
  tags: string[];
}

export const STUDY_TIPS: StudyTip[] = [
  {
    id: 'lower-bar-starting',
    title: 'Lower the bar for starting',
    summary: 'Do one question badly gets you further than waiting to feel ready for a perfect study session.',
    fullContent: `Many aspirants struggle with perfectionism when starting study sessions. You might wait for the perfect time, perfect mood, perfect environment, or perfect level of readiness before diving into preparation. This perfectionism creates a vicious cycle: the more you wait for ideal conditions, the more anxiety builds, and the harder it becomes to start.

The key insight is that action, even imperfect action, compounds far more than perfect inaction. Research in behavioral psychology shows that 15 minutes of studying badly beats zero minutes of perfect study. Here's why:

1. Momentum builds: Starting creates psychological momentum. The hardest part is the first step. Once you begin, your brain shifts into work mode and continuation becomes natural.

2. Imperfect practice teaches more than passive preparation: Attempting even one question badly teaches you what you don't know. This gap-finding is invaluable. You learn exactly where to focus.

3. Beats procrastination: Perfectionism often masks fear and procrastination. By accepting "bad" first attempts, you eliminate the excuse not to start.

4. Builds confidence through repetition: Starting despite imperfection creates a track record. After 10 imperfect starts, you feel capable. After 100, you're unstoppable.

For UPSC preparation, this means: Don't wait to understand an entire chapter before attempting previous year questions. Don't memorize everything before writing a mock answer. Start with messy first attempts, learn what you don't know, then refine.`,
    category: 'mindset',
    difficulty: 'beginner',
    benefits: [
      'Overcomes perfectionism paralysis',
      'Builds study momentum quickly',
      'Reveals knowledge gaps early',
      'Creates consistent study habit',
      'Reduces anxiety and overthinking'
    ],
    implementationGuide: `Start with a commitment to just one question or task, regardless of your readiness level. Set a 15-minute timer. Begin immediately without preparation. Write or solve whatever comes to mind, even if unsure. After 15 minutes, review what you got wrong and research the gaps. This becomes your focused learning target. Repeat this daily with increasing complexity.`,
    checklist: [
      'Set a 15-minute timer for one question',
      'Start without preparation or review',
      'Complete the attempt, noting confidence level',
      'Review and identify gaps immediately',
      'Schedule 30 minutes to study the gaps'
    ],
    estimatedTimeToMastery: 7,
    source: 'James Clear (Atomic Habits), Stanford persuasive technology research',
    relatedFeatures: ['focus', 'tracker', 'exams'],
    examRelevance: 'All stages: Prelims question practice, Mains answer writing, Interview preparation',
    tags: ['psychology', 'productivity', 'confidence', 'prelims', 'mains']
  },

  {
    id: 'stop-studying-smart-topics',
    title: 'Stop studying what already makes you feel smart',
    summary: 'The topic you keep skipping probably needs that extra hour more than the ones you enjoy.',
    fullContent: `A cognitive bias called the "comfort zone effect" makes us gravitate to topics we already understand well. When you study about Mughal emperors and find you already know the content, it feels productive and satisfying. This false sense of accomplishment is dangerous: you're reinforcing what you already know while avoiding your weak areas.

This bias has three mechanisms:

1. Illusion of competence: When material feels easy, your brain generates positive emotions, tricking you into thinking you're preparing well. But easy topics don't strengthen your knowledge-they just feel good.

2. Opportunity cost: Every hour spent on strong topics is an hour not spent on weak topics. With UPSC's vast syllabus, this opportunity cost is enormous. One weak area in a 2000-mark exam can tank your score.

3. The Dunning-Kruger effect: Ironically, your weakest areas often feel like they don't need study. You don't know what you don't know, so those gaps feel unimportant. Meanwhile, strong topics feel like they always need "just a bit more review."

For UPSC: If you've already scored 85/100 on modern history mocks but struggle with environment topics (scoring 55/100), you should flip your time allocation. Spend 80% of your effort on environment and 20% on modern history maintenance.

The discomfort is the signal. If a topic makes you want to skip it, that's exactly where you need to invest time.`,
    category: 'strategy',
    difficulty: 'intermediate',
    benefits: [
      'Plugs knowledge gaps effectively',
      'Maximizes exam score potential',
      'Breaks comfort-zone learning bias',
      'Allocates study time efficiently',
      'Builds comprehensive preparation'
    ],
    implementationGuide: `Audit your mock test scores across all topics. Rank topics by weakest to strongest. Take the bottom 3 weakest topics and allocate 70% of your weekly study time to them. For each weak topic, use active recall (write answers without notes) and spaced repetition (review after 1, 3, 7, 14 days). Force yourself to practice weak areas in your peak energy hours, not your lowest.`,
    checklist: [
      'Score your last 5 practice tests topic-wise',
      'Identify your bottom 3 weak topics',
      'Schedule weak topics during peak energy hours',
      'Complete 3 practice questions on each weak topic daily',
      'Review weak-topic mistakes twice (day 1 and day 7)'
    ],
    estimatedTimeToMastery: 14,
    source: 'Cal Newport (Deep Work), research on deliberate practice',
    relatedFeatures: ['syllabus', 'tracker', 'exams'],
    examRelevance: 'All stages: Identifies preparation gaps, improves sectional scores',
    tags: ['strategy', 'exam-prep', 'scoring', 'prelims', 'mains']
  },

  {
    id: 'practice-test-humility',
    title: 'Let the practice test humble you',
    summary: 'Finding out what you don\'t know is the whole point. Check your notes after you try.',
    fullContent: `Many aspirants treat practice tests as "mock exams to measure progress" rather than "learning tools to identify gaps." This subtle mindset difference changes everything about how effectively you study.

When you approach a practice test with the goal of measuring progress, you try to do your best and score high. When questions are tough, you get anxious. When you score lower than expected, you feel discouraged. This creates emotional resistance to taking practice tests, so you take them less frequently or avoid harder papers altogether.

But practice tests serve a different function: they're diagnostic tools. They reveal exactly what you don't know, in real exam conditions, with real time pressure. This information is invaluable-far more valuable than the score itself.

Here's the science: Learning through errors (desirable difficulty) is proven to create stronger, longer-lasting memory than learning from correct answers. When you get a question wrong on a practice test, your brain flags that area as "critical gaps." You then study that area with focused attention. This focused study on revealed gaps is 3-5x more efficient than general studying.

The key shift: Stop caring about your score. Start being fascinated by your wrong answers. Each wrong answer is a gift-it shows you exactly where your exam will lose marks unless you fix it now.`,
    category: 'mindset',
    difficulty: 'intermediate',
    benefits: [
      'Converts practice tests from anxiety to learning',
      'Identifies knowledge gaps accurately',
      'Prioritizes study time by actual weaknesses',
      'Builds psychological resilience',
      'Improves actual exam performance'
    ],
    implementationGuide: `After every practice test, spend as much time analyzing mistakes as you spent taking the test. For each wrong answer, write: (1) What was the right answer? (2) Why did I get it wrong? (3) What concept did I misunderstand? (4) How will I remember this for the exam? Don't just check the answer key and move on. This analysis is where learning happens.`,
    checklist: [
      'Complete practice test in one sitting',
      'Wait 1 hour before checking answers',
      'Spend equal time on analysis as taking the test',
      'Write reason for each wrong answer (not just the answer)',
      'Schedule review of wrong-answer topics for next 7 days'
    ],
    estimatedTimeToMastery: 10,
    source: 'Robert Bjork (Learning and Forgetting), Daniel Kahneman (Thinking, Fast and Slow)',
    relatedFeatures: ['focus', 'tracker', 'exams'],
    examRelevance: 'All stages: Prelims mock analysis, Mains answer evaluation, Interview prep',
    tags: ['learning', 'practice-test', 'mistakes', 'resilience', 'scoring']
  },

  {
    id: 'highlighted-page-trap',
    title: 'A highlighted page does not owe you a good grade',
    summary: 'Turn the heading into a question. Close the book. Answer it. That\'s studying.',
    fullContent: `Many aspirants equate passive reading with learning. You read a chapter, highlight important points, and feel productive. But highlighter use creates an illusion of learning called the "fluency illusion": because the highlighted text feels familiar (you just read it), your brain incorrectly concludes you've learned it.

Neuroscience shows that reading and highlighting activate different brain regions than retrieval and recall. When you read, your brain processes incoming information. When you highlight, your brain makes aesthetic judgments. Neither creates the neural pathways needed for long-term memory or exam performance.

What actually creates memory is retrieval practice: attempting to recall information from memory without looking at notes. This struggle (called "desirable difficulty") forces your brain to strengthen neural pathways.

Here's the problem with highlighting: It's a form of passive re-exposure. When exam day comes, you haven't practiced retrieving the information-you've only practiced reading it. Your brain hasn't built the retrieval pathways. So despite having highlighted everything, you can't recall it under exam pressure.

The solution is active recall: convert passive reading into question-and-answer format. This forces retrieval practice during studying, so by exam day, retrieval is automatic.`,
    category: 'execution',
    difficulty: 'beginner',
    benefits: [
      'Converts passive reading to active learning',
      'Creates stronger long-term memory',
      'Improves exam recall under pressure',
      'Faster studying (less passive time)',
      'Better retention of complex topics'
    ],
    implementationGuide: `For every section you read, don't highlight. Instead, write 2-3 questions that test the main concepts. Close the book. Answer the questions from memory. Only then check your answers against the text. This one practice-writing questions, closing the book, answering-replaces hours of passive reading and highlighting.`,
    checklist: [
      'Read a section without highlighting',
      'Write 2-3 questions testing main concepts',
      'Close the book completely',
      'Answer questions from memory only',
      'Check answers and note gaps'
    ],
    estimatedTimeToMastery: 7,
    source: 'Henry Roediger (Test-Enhanced Learning), Barbara Oakley (Learning How to Learn)',
    relatedFeatures: ['library', 'tracker', 'exams'],
    examRelevance: 'All stages: Prelims revision, Mains concept understanding, interview prep',
    tags: ['active-recall', 'studying', 'memory', 'prelims', 'mains']
  },

  {
    id: 'read-rubric-first',
    title: 'Read the rubric before doing the most',
    summary: 'Find out what actually earns marks before spending two hours on something nobody asked for.',
    fullContent: `A rubric is a grading criteria-it tells you exactly what the examiner will mark. For UPSC, the UPSC marks scheme (available for Mains papers) and the Civil Services Examination bulletin define what answers should contain.

Many Mains aspirants write 500-word perfect answers to a 250-word question because they never read the rubric. They lose marks not because their content is wrong, but because they misunderstood what was being asked. Some write about historical context when the question asks for current implications. Some provide exhaustive lists when the rubric rewards focused depth.

This wastes hours of preparation. You're perfecting answers on the wrong criteria.

The rubric-first principle means: Before writing practice answers, before studying a topic, before creating notes-understand exactly what the examiner will mark. For UPSC Mains: How many marks per word? How many parts does the answer have? What's the ideal structure? For Prelims: Which topics appear most? What's the trick in common wrong answers?

By studying the rubric first, you study smarter. Every hour of preparation aligns with actual marking criteria, not imagined criteria.`,
    category: 'strategy',
    difficulty: 'beginner',
    benefits: [
      'Aligns study with actual marking criteria',
      'Avoids wasted preparation',
      'Improves answer structure automatically',
      'Increases Mains score efficiency',
      'Clarifies what examiners actually want'
    ],
    implementationGuide: `Obtain official rubrics: UPSC marks schemes for 10 recent Mains papers, UPSC Prelims analysis reports, interview evaluation criteria (from UPSC official sources). For each type of question (Mains essay, case study, short answer), extract the marking pattern. Create a one-page "marks map" showing: points per word, required sections, what earns marks, what loses marks. Reference this before every practice answer.`,
    checklist: [
      'Find official UPSC rubrics/marks schemes',
      'Analyze 5 recent papers for marking patterns',
      'Create a "marks map" for each question type',
      'Reference rubric before writing every practice answer',
      'Review your answers against rubric, not your feelings'
    ],
    estimatedTimeToMastery: 5,
    source: 'UPSC official marks schemes, John Hattie (Visible Learning)',
    relatedFeatures: ['exams', 'library', 'tracker'],
    examRelevance: 'Mains answer writing: Critical for Mains strategy',
    tags: ['mains', 'strategy', 'answer-writing', 'scoring']
  },

  {
    id: 'stop-careless-mistakes',
    title: 'Stop calling every mistake careless',
    summary: 'Find the exact step that went wrong. "Be more careful" is not much of a strategy.',
    fullContent: `When you get a question wrong, the temptation is to dismiss it: "Oh, that was a careless mistake. I know the concept." But this dismissal prevents learning. Careless mistakes are rarely random errors-they're system failures that will repeat on exam day unless you fix the root cause.

Cognitive psychology distinguishes between three types of errors:

1. Conceptual errors: You misunderstand the concept itself. This requires studying the concept again.

2. Procedural errors: You understand the concept but execute the procedure wrong. Example: You know how to solve for X, but consistently forget a step in the algebraic process.

3. Attention errors: You understand and can execute correctly, but missed a detail in the question. Example: The question asked for "environmental impact in millions of tons" but you calculated in "tons."

Most aspirants treat all three as "careless mistakes" and move on. But only type 3 is truly "careless." Types 1 and 2 require specific fixes.

For UPSC: If you consistently miss "which of the following is NOT true" questions, that's not careless-that's a reading procedure issue. You scan for true statements and don't double-check for the negative. The fix: Always underline qualifiers (not, except, never) before reading options.

By diagnosing the exact error type, you prevent recurrence.`,
    category: 'execution',
    difficulty: 'intermediate',
    benefits: [
      'Prevents recurring mistakes',
      'Identifies true knowledge gaps',
      'Improves exam accuracy',
      'Creates specific, actionable fixes',
      'Builds self-awareness in learning'
    ],
    implementationGuide: `For every wrong answer, write the specific error type: (1) Did I misunderstand the concept? (2) Did I execute a procedure wrong? (3) Did I miss a detail in the question? Then create a specific fix: Concept errors - study that concept from first principles. Procedure errors - practice the procedure 5 times slowly, then 5 times faster. Attention errors - create a checklist (underline negatives, re-read dates, verify units) to run before every answer.`,
    checklist: [
      'List last 10 wrong answers from practice tests',
      'Classify each as conceptual, procedural, or attention error',
      'For each type, write specific fixing strategy',
      'Create a personal error-prevention checklist',
      'Use checklist on next 10 practice tests'
    ],
    estimatedTimeToMastery: 10,
    source: 'John Hattie (Visible Learning), Daniel Willingham (Why Students Don\'t Like School)',
    relatedFeatures: ['focus', 'tracker', 'exams'],
    examRelevance: 'All stages: Prelims accuracy, Mains answer precision, Interview confidence',
    tags: ['mistakes', 'accuracy', 'procedure', 'scoring', 'prelims']
  },

  {
    id: 'flashcard-difficulty',
    title: 'Make the flashcards less forgiving',
    summary: 'One fact per card. Say the answer before flipping. "I basically knew that" does not count.',
    fullContent: `Flashcards are powerful if used correctly, but most aspirants use them in ways that create illusions of learning.

Common mistakes with flashcards:

1. Too much information per card: You create cards with entire paragraphs. When you see the front, you half-remember something, flip the card, and think "Yes, I knew that!" But during the exam, you won't have the front of the card triggering your memory. Cards should contain one fact per card.

2. Accepting "I basically knew that": Your brain is excellent at pattern-matching. When you see "Constitutional amendments" on the front and read "26 amendments in India" on the back, your brain says "Yes, I know that." But can you recall "26 amendments" when the exam asks "How many constitutional amendments did India have?" Probably not. Only count a card as learned if you can retrieve the answer from memory before flipping.

3. No retrieval struggle: Retrieval should feel hard. If a card feels easy, you might actually know it-or your card is too easy. Cards should trigger genuine retrieval struggle, then satisfaction when you remember.

4. No spaced repetition schedule: Flashcard apps like Anki use spaced repetition, but many aspirants use physical cards randomly. The science is clear: review a card the next day, then 3 days later, then 7 days later, then 14 days. This spacing creates exponentially stronger memories than daily review.

For UPSC: Instead of "Montagu-Chelmsford Reforms - Explain fully" (too hard to fit in a card), create multiple cards: "Montagu-Chelmsford Reforms - when?" "Montagu-Chelmsford Reforms - main features?" "Montagu-Chelmsford Reforms - why were they introduced?" Each card has one retrieval target.`,
    category: 'execution',
    difficulty: 'beginner',
    benefits: [
      'Converts flashcards to real learning',
      'Improves actual recall ability',
      'Creates stronger, longer memories',
      'Reduces false confidence',
      'Improves exam performance'
    ],
    implementationGuide: `Use a spaced-repetition app like Anki (free) rather than physical cards. Create cards with one fact per card. Front: Question or trigger. Back: One-sentence answer maximum. When reviewing, say your answer out loud before flipping. If you hesitate or get it wrong, mark it for earlier review. Use the app's scheduling so cards return at optimal intervals (1 day, 3 days, 7 days, 14 days). Aim to see each card 5-7 times total before mastery.`,
    checklist: [
      'Install Anki or similar spaced-repetition app',
      'Create 20 flashcards from one topic',
      'Ensure one fact per card, one-sentence answers',
      'Practice saying answer before flipping',
      'Review daily using app spaced schedule',
      'Mark cards as "hard" to increase review frequency'
    ],
    estimatedTimeToMastery: 7,
    source: 'Herman Ebbinghaus (Forgetting Curve), Piotr Wosniak (SuperMemo research)',
    relatedFeatures: ['library', 'tracker', 'exams'],
    examRelevance: 'All stages: Prelims fact retention, Mains terminology, Interview preparation',
    tags: ['flashcards', 'memory', 'anki', 'retention', 'prelims']
  },

  {
    id: 'assignment-deadline-ugly',
    title: 'Give the assignment a deadline for being ugly',
    summary: 'Get a rough version down while there is still time to make it good.',
    fullContent: `Perfectionism in Mains answer writing manifests in a specific way: you spend 90% of your time perfecting 10% of your answer. You write an introduction, refine it five times, polish each sentence, and by the time you're done, you've only written a quarter of the full answer.

This creates a false paradox: The more you try to perfect, the more incomplete and lower-scoring your answers become. Because UPSC Mains marks based on content coverage and structure, an 80% complete answer scored across all required sections outperforms a 25% complete answer with perfect sentences.

The solution is constraint-based writing: Set a "deadline for ugly." For a 1000-word Mains answer, your process becomes:

- Minute 0-5: Outline main points
- Minute 5-15: Write rough draft (grammar doesn't matter, spelling mistakes are fine)
- Minute 15-25: Reorganize for structure and add missing points
- Minute 25-35: Polish language and fix critical errors
- Minute 35-40: Proofread for clarity

This forces you to draft the entire answer before perfectionism kicks in. You end with a complete, imperfect answer that scores better than an incomplete, perfect one.

For UPSC Mains, the examiner expects some grammatical imperfections. They're looking for content, structure, and clarity-not prose perfection.`,
    category: 'strategy',
    difficulty: 'intermediate',
    benefits: [
      'Completes answers instead of perfecting fragments',
      'Improves actual Mains score',
      'Reduces perfectionism stress',
      'Builds time-management skills',
      'Creates consistent answer coverage'
    ],
    implementationGuide: `Next practice Mains test: Write with the "ugly deadline" process. Spend 50% of your time on rough drafting (outline, complete draft, all ideas down). Spend 50% on refinement (reorganize, improve language, proofread). Never spend more than 50% on perfection. Grade your answer by content coverage first (did you address all parts of the question?), then by language quality. You'll find that content coverage matters far more than prose quality.`,
    checklist: [
      'Set a 10-minute "ugly draft" deadline',
      'Write full outline and complete draft (don\'t perfect)',
      'Check that you addressed all parts of the question',
      'Reorganize for logical flow (5 minutes)',
      'Polish language and fix errors (remaining time)',
      'Submit even if not perfect'
    ],
    estimatedTimeToMastery: 14,
    source: 'Anne Lamott (Bird by Bird), Cal Newport (Deep Work)',
    relatedFeatures: ['focus', 'tracker', 'exams'],
    examRelevance: 'Mains answer writing: Critical for time management and score improvement',
    tags: ['mains', 'writing', 'perfectionism', 'strategy', 'time-management']
  },

  {
    id: 'stop-perfect-plans',
    title: 'Stop making plans for yourself who never gets tired',
    summary: 'Leave room for breaks, delays, and the chapter that takes twice as long as expected.',
    fullContent: `Many UPSC aspirants create study plans based on an idealized version of themselves: a version who studies 8 hours every single day without fatigue, never gets sick, never has a bad day, and maintains perfect discipline.

Then reality hits. You study for 3 hours and get exhausted. A family emergency eats a week. You read a chapter and it takes twice as long as you planned. By day 5, your plan is in tatters, and you feel like a failure.

The issue is not your discipline-it's your plan. You're planning for a fictional person, not the real you.

Behavioral science shows that realistic plans account for three things:

1. Variable energy: Some days you have 8 hours of quality study; other days, 2 hours. A good plan has flexibility, not rigid targets.

2. Unexpected delays: Every topic has surprises. Some chapters need 1 hour; others need 3 hours. Plans should have buffer time, not just allocated time.

3. Rest: Your brain needs breaks to consolidate memory. Plans that front-load studying and back-load rest fail. Optimal plans distribute study and rest.

The solution: Build a "plan with slack." Instead of "Study 8 hours daily," plan "Study 5-7 hours daily with 1 hour buffer." Instead of "Complete syllabus in 6 months," plan "Complete core by month 5, revision buffer in month 6." This isn't lazy-it's realistic.`,
    category: 'mindset',
    difficulty: 'beginner',
    benefits: [
      'Creates realistic, achievable plans',
      'Reduces plan-failure demoralization',
      'Builds sustainable study habits',
      'Accounts for variability and emergencies',
      'Improves long-term consistency'
    ],
    implementationGuide: `Create your next study plan with built-in slack: (1) Estimate daily study hours realistically (not ideally). (2) Build 20% buffer time for each topic (if planning 10 hours, allocate 12). (3) Schedule 1-2 light study days per week for recovery. (4) Front-load urgent topics; back-load flexible topics. (5) Review plan weekly and adjust, don't feel guilty. A plan that bends is better than a plan that breaks.`,
    checklist: [
      'List your average daily study hours (realistic, not ideal)',
      'Calculate 20% buffer time for each topic',
      'Schedule 1-2 recovery/light days weekly',
      'Identify your urgent vs. flexible topics',
      'Allocate urgent topics to weeks when you have energy',
      'Build 2-week buffer before exams'
    ],
    estimatedTimeToMastery: 7,
    source: 'James Clear (Atomic Habits), Daniel Kahneman (Planning Fallacy)',
    relatedFeatures: ['planner', 'tracker', 'exams'],
    examRelevance: 'All stages: Prelims preparation, Mains revision, Interview prep timeline',
    tags: ['planning', 'motivation', 'sustainability', 'strategy', 'self-awareness']
  },

  {
    id: 'exhaustion-not-credit',
    title: 'Being exhausted is not extra credit',
    summary: 'Set a stopping time. There will always be one more thing to review.',
    fullContent: `A pervasive myth in UPSC culture: more hours = better score. Many aspirants treat exhaustion as a badge of honor. "I studied 12 hours today" implies dedication and hard work. Rest is seen as laziness.

But neuroscience contradicts this completely. Your brain consolidates memories during sleep and rest, not during waking study. A landmark study by William Dement found that memory consolidation requires sleep. Studying for 12 hours without adequate sleep actually degrades memory formation compared to studying 6 hours with 8 hours of sleep.

Additionally, exhaustion impairs judgment, increases mistakes, reduces creativity, and decreases information retention. When exhausted, your brain enters stress mode, releasing cortisol, which inhibits the hippocampus (memory formation center).

The irony: By pushing beyond exhaustion, you're actually reducing the learning efficiency of your previous study hours.

The key shift: Stop measuring study by hours. Start measuring study by learning outcome. A 90-minute focused session might teach you more than a 4-hour exhausted session. Quality learning matters infinitely more than hours logged.

For UPSC, one of the highest-scoring aspirants often report studying 4-6 high-quality hours daily, plus sleep and exercise. The lowest-scoring aspirants often report 10-12 exhausted hours daily.`,
    category: 'wellbeing',
    difficulty: 'beginner',
    benefits: [
      'Improves actual memory formation',
      'Reduces mistakes and burnout',
      'Increases learning per hour',
      'Improves long-term consistency',
      'Better physical and mental health'
    ],
    implementationGuide: `Set a stopping time: "I study from 6 AM to 11 AM, then evening session 4 PM to 7 PM. At 7 PM, I stop, regardless of what's left." This boundary forces efficiency: you learn to prioritize during your study window. Outside the window, rest. Sleep 7-8 hours minimum. Exercise 30 minutes daily (walking, stretching, gym). Treat rest as essential to learning, not as a loss of study time.`,
    checklist: [
      'Set a daily study end time and honor it',
      'Calculate your actual focused study hours daily',
      'Sleep 7-8 hours minimum (non-negotiable)',
      'Exercise 30 minutes daily',
      'Weekly review: Quality of learning vs. Hours logged',
      'Take 1 full rest day per week (zero studying)'
    ],
    estimatedTimeToMastery: 14,
    source: 'William Dement (Sleep research), James Maas (Power Sleep), Matthew Walker (Why We Sleep)',
    relatedFeatures: ['wellness', 'tracker', 'settings'],
    examRelevance: 'All stages: Sustainable preparation, burnout prevention, optimal performance',
    tags: ['wellbeing', 'sleep', 'burnout-prevention', 'health', 'sustainability']
  },

  {
    id: 'pomodoro',
    title: 'Pomodoro: short focused sprints',
    summary: 'Study for 25 minutes, then rest for 5. Short sprints are easier to start and easier to repeat.',
    fullContent: `The Pomodoro method splits study time into short, timed sprints with a break after each one. A common pattern is 25 minutes of focus and 5 minutes of rest, with a longer break after every fourth sprint.

The timer gives the session a clear start and a clear end. That makes it easier to begin, because you only commit to one sprint, and it gives you a natural point to stand up, drink water and rest your eyes.

You can change the lengths to suit you. Some people prefer longer sprints for deep reading and shorter ones for practice questions.`,
    category: 'execution',
    difficulty: 'beginner',
    benefits: [
      'Makes starting easier',
      'Builds regular breaks into the day',
      'Gives a simple way to count focused sessions'
    ],
    implementationGuide: `Pick one task. Start a 25 minute timer and work on only that task. When the timer ends, rest for about 5 minutes away from your screen. After four sprints, take a longer break of 15 to 30 minutes. Adjust the lengths if they do not suit you.`,
    checklist: [
      'Pick one task for the sprint',
      'Start the timer and silence distractions',
      'Rest for about 5 minutes when it ends',
      'Take a longer break after four sprints'
    ],
    estimatedTimeToMastery: 3,
    source: 'Francesco Cirillo, Pomodoro Technique',
    relatedFeatures: ['focus'],
    examRelevance: 'All exams: useful for reading, revision and timed practice',
    tags: ['focus', 'timer', 'breaks', 'productivity']
  },

  {
    id: 'lozanov',
    title: 'A calm review, Lozanov style',
    summary: 'After studying, reread your notes slowly with calm, low volume music. Keep it only if it suits you.',
    fullContent: `Georgi Lozanov's suggestopedia is a teaching approach built around a relaxed setting and calm music. Many learners borrow a simple version of it: a slow, relaxed reread of notes while quiet instrumental music plays.

This is not a proven shortcut and it does not work for everyone. Some people find music distracting. Treat it as an experiment: try it for a few review sessions and compare how you feel against reviewing in silence.`,
    category: 'wellbeing',
    difficulty: 'beginner',
    benefits: [
      'Makes review feel calmer',
      'Gives revision a gentle routine',
      'Easy to test and drop'
    ],
    implementationGuide: `After a study block, sit comfortably and play calm music at a low volume, without lyrics. Reread your notes slowly, without trying to memorize anything. Do this for 10 to 15 minutes. If the music distracts you, switch to silence.`,
    checklist: [
      'Choose calm music without lyrics',
      'Keep the volume low',
      'Reread your notes slowly for 10 to 15 minutes',
      'Compare with a silent review and keep what suits you'
    ],
    estimatedTimeToMastery: 7,
    source: 'Georgi Lozanov, suggestopedia',
    relatedFeatures: ['library'],
    examRelevance: 'All exams: a relaxed way to end a revision block',
    tags: ['review', 'music', 'calm', 'revision']
  },

  {
    id: 'active-recall',
    title: 'Active recall',
    summary: 'Close the book and write what you remember. Then check what you missed.',
    fullContent: `Active recall means pulling information out of memory instead of rereading it. After studying a topic, close your notes and try to write or say everything you remember. Then open the notes and mark what you missed.

Rereading can feel productive because the text looks familiar. Recalling shows what you really know and points you at the gaps to work on next.`,
    category: 'strategy',
    difficulty: 'beginner',
    benefits: [
      'Shows real gaps quickly',
      'Makes revision more focused',
      'Works with any subject'
    ],
    implementationGuide: `Study a topic for a short block. Close the book. On a blank page, write everything you remember, or answer a few questions you set yourself. Check against your notes, mark the gaps, and revisit them in your next session.`,
    checklist: [
      'Study one topic for a short block',
      'Close the book and write what you remember',
      'Check your notes and mark the gaps',
      'Revisit the gaps in the next session'
    ],
    estimatedTimeToMastery: 7,
    source: 'Common study practice, often called retrieval practice',
    relatedFeatures: ['focus', 'library'],
    examRelevance: 'All exams: facts, concepts and answer writing',
    tags: ['recall', 'revision', 'memory', 'practice']
  },

  {
    id: 'spaced-repetition',
    title: 'Spaced repetition',
    summary: 'Revisit a topic after 1 day, 3 days, then a week. Small repeats add up.',
    fullContent: `Spaced repetition means reviewing a topic several times with gaps in between, instead of all at once. A simple schedule is to revisit it after a day, then after a few days, then after a week or more.

Each review is short. If a topic feels shaky, bring the next review closer. If it feels solid, spread it out.`,
    category: 'strategy',
    difficulty: 'intermediate',
    benefits: [
      'Spreads revision over time',
      'Keeps older topics from fading',
      'Short reviews fit into busy days'
    ],
    implementationGuide: `After you first study a topic, note the date. Review it after 1 day, then 3 days, then a week. Keep each review short and use active recall. Move the next review closer for weak topics and further out for strong ones.`,
    checklist: [
      'Note the date you first study each topic',
      'Review after 1 day, 3 days and a week',
      'Use recall, not just rereading',
      'Adjust the gaps by how well you remember'
    ],
    estimatedTimeToMastery: 14,
    source: 'Common study practice, often attributed to the spacing effect',
    relatedFeatures: ['planner', 'syllabus'],
    examRelevance: 'All exams: long syllabi that need repeated revision',
    tags: ['revision', 'schedule', 'memory', 'planning']
  },

  {
    id: 'feynman',
    title: 'The Feynman method',
    summary: 'Explain a topic in simple words, as if to a friend. Gaps show up quickly.',
    fullContent: `The Feynman method is a way to test your own understanding. Pick a topic and explain it in plain words, as if teaching a friend who is new to it. Where you get stuck or fall back on jargon, you have found a gap.

Go back to your source, fill the gap, and explain again until the explanation is simple and clear.`,
    category: 'strategy',
    difficulty: 'intermediate',
    benefits: [
      'Tests real understanding',
      'Finds gaps you did not notice',
      'Helps with answer writing and interviews'
    ],
    implementationGuide: `Choose one topic. Write or say a simple explanation without looking at your notes. Mark where you hesitate or use jargon. Return to the source for those parts, then explain again in simpler words.`,
    checklist: [
      'Pick one topic',
      'Explain it in simple words without notes',
      'Mark where you got stuck',
      'Fill the gaps and explain again'
    ],
    estimatedTimeToMastery: 7,
    source: 'Named after physicist Richard Feynman',
    relatedFeatures: ['library'],
    examRelevance: 'All exams: concepts, essays and interview preparation',
    tags: ['understanding', 'explaining', 'concepts', 'revision']
  },
  {
    id: 'pareto',
    title: 'The Pareto principle (80/20)',
    summary: 'Give your best hours to the topics that carry the most marks.',
    fullContent: `Not every topic is worth the same in the exam. The Pareto principle, often called the 80/20 rule, suggests that a small share of topics brings a large share of the marks.

Use the official syllabus and previous year papers to see which topics are asked most often. Study those first, in your freshest hours, and cover the rest in shorter revision blocks. It is a rule of thumb, not an exact ratio: the point is to spend your effort where the questions are.`,
    category: 'strategy',
    difficulty: 'beginner',
    benefits: [
      'Puts your effort where the marks are',
      'Makes a long syllabus feel manageable',
      'Gives a clear order for revision'
    ],
    implementationGuide: `List the topics in your exam syllabus. Go through previous year papers and mark the topics that come up most often. Study those first, in the hours when you think best, and keep shorter revision blocks for the rest.`,
    checklist: [
      'List the topics in your exam syllabus',
      'Mark the ones that appear most often in previous papers',
      'Study those first, in your freshest hours',
      'Cover the rest in shorter revision blocks'
    ],
    estimatedTimeToMastery: 7,
    source: 'Named after the economist Vilfredo Pareto',
    relatedFeatures: ['syllabus', 'planner'],
    action: { label: 'Review syllabus topics', href: '/syllabus', icon: 'menu_book' },
    examRelevance: 'All exams: deciding what to study first',
    tags: ['priorities', 'syllabus', 'previous papers', 'planning']
  },
  {
    id: 'twenty-twenty-twenty',
    title: 'The 20-20-20 eye rule',
    summary: 'Every 20 minutes on a screen, look 20 feet away for 20 seconds.',
    fullContent: `A common eye-care guideline for long screen sessions. Every 20 minutes of screen time, pause and look at something about 20 feet (6 metres) away for at least 20 seconds. Blink fully a few times, then carry on.

Smart Aspirant can remind you gently. You can turn eye-break reminders on or off in Settings, under Study wellness.`,
    category: 'wellbeing',
    difficulty: 'beginner',
    benefits: [
      'Gives your eyes regular short breaks',
      'Fits into any study session',
      'Works alongside Focus sessions'
    ],
    implementationGuide: `Every 20 minutes of screen time, pause. Look at something about 20 feet (6 metres) away for at least 20 seconds. Blink fully a few times, then carry on. Turn on eye-break reminders in Settings if you want a gentle prompt.`,
    checklist: [
      'Pause after every 20 minutes of screen time',
      'Look at something about 20 feet (6 metres) away',
      'Keep looking for at least 20 seconds',
      'Blink fully a few times, then carry on'
    ],
    estimatedTimeToMastery: 3,
    source: 'A common eye-care guideline for screen use',
    relatedFeatures: ['wellness', 'focus'],
    action: { label: 'Configure eye breaks', href: '/settings#wellness', icon: 'tune' },
    examRelevance: 'All exams: long screen-based study days',
    tags: ['eyes', 'breaks', 'screen time', 'wellbeing']
  },
  {
    id: 'hundred-wants',
    title: 'The 100 wants exercise',
    summary: 'Write down 100 things you would love to do, learn or become. It shows what you want for yourself, beyond what others expect.',
    fullContent: `A long preparation can make it easy to lose sight of what you want for yourself, beyond the exam and beyond other people's expectations. This journaling exercise brings it back into view.

Give yourself 30 to 45 quiet minutes. Imagine that money, age, fear, time and other people's opinions are not holding you back. Write down 100 things you would love to experience, achieve, create, learn or become. Do not plan how yet.

You will probably get stuck partway. Keep going; pushing past that point is part of the exercise. Notice the thoughts that say "that is not possible", but do not let them decide.

Then pick five wants that excite you and ask what having each one would give you. Look at the reasons you have been giving yourself for why you cannot have them, and check whether they are actually true. Finally, choose one and take a small step towards it within seven days.

You do not need to achieve any of these to be good enough. The point is to see what is possible when fear and old habits stop setting the limits.`,
    category: 'mindset',
    difficulty: 'beginner',
    benefits: [
      'Shows what matters to you, not only what is expected of you',
      'Brings limiting beliefs into view so you can question them',
      'Ends with one small, real step within a week'
    ],
    implementationGuide: `Set aside 30 to 45 quiet minutes with a notebook. Write 100 wants without judging them. Circle five that excite you and write what each would give you. Question the reasons you think you cannot have them, then pick one small step for this week.`,
    checklist: [
      'Set aside 30 to 45 quiet minutes',
      'Write 100 wants without planning how',
      'Keep going when you get stuck',
      'Pick five that excite you and ask what each would give you',
      'Question the reasons you think you cannot have them',
      'Take one small step towards one of them within seven days'
    ],
    estimatedTimeToMastery: 7,
    source: 'A journaling exercise from coaching practice',
    relatedFeatures: ['library'],
    examRelevance: 'All aspirants: motivation during long preparation, and the "why this career" question',
    tags: ['journaling', 'motivation', 'clarity', 'goals', 'reflection']
  }
];

export const TIPS_BY_CATEGORY = {
  mindset: STUDY_TIPS.filter(t => t.category === 'mindset'),
  strategy: STUDY_TIPS.filter(t => t.category === 'strategy'),
  execution: STUDY_TIPS.filter(t => t.category === 'execution'),
  wellbeing: STUDY_TIPS.filter(t => t.category === 'wellbeing')
};

export const TIPS_BY_DIFFICULTY = {
  beginner: STUDY_TIPS.filter(t => t.difficulty === 'beginner'),
  intermediate: STUDY_TIPS.filter(t => t.difficulty === 'intermediate'),
  advanced: STUDY_TIPS.filter(t => t.difficulty === 'advanced')
};
