export interface Topic {
    title: string;
    subtopics: number;
    xp: number;
    completed?: boolean;
    reward?: number;
    progress?: number;
}

export interface SubjectData {
    id: string;
    title: string;
    priority: 'High' | 'Medium' | 'Low';
    description: string;
    completion: number;
    color: string;
    chapters: {
        id: number;
        title: string;
        details: string;
        topics: Topic[];
    }[];
}

export const SUBJECTS_DATA: Record<string, SubjectData> = {
    'Polity': {
        id: 'Polity',
        title: 'Indian Polity',
        priority: 'High',
        description: 'Based on M. Laxmikanth. Covers constitutional framework, system of government, and constitutional bodies.',
        completion: 65,
        color: 'text-primary',
        chapters: [
            {
                id: 1,
                title: 'Constitutional Framework',
                details: '4 Subtopics • 120 XP Available',
                topics: [
                    { title: 'Historical Background', subtopics: 0, xp: 30, completed: true },
                    { title: 'Making of the Constitution', subtopics: 0, xp: 30, progress: 45, reward: 30 },
                    { title: 'Salient Features of Constitution', subtopics: 0, xp: 30 },
                    { title: 'Preamble of the Constitution', subtopics: 0, xp: 30 }
                ]
            },
            {
                id: 2,
                title: 'System of Government',
                details: '5 Subtopics • 150 XP Available',
                topics: []
            }
        ]
    },
    'History': {
        id: 'History',
        title: 'History',
        priority: 'High',
        description: 'Covers Ancient, Medieval, and Modern History along with Art & Culture.',
        completion: 40,
        color: 'text-orange-600',
        chapters: [
            {
                id: 1,
                title: 'Modern Indian History',
                details: '6 Subtopics • 180 XP Available',
                topics: [
                    { title: 'Advent of Europeans', subtopics: 0, xp: 30, completed: true },
                    { title: 'British Expansion', subtopics: 0, xp: 30 }
                ]
            },
            {
                id: 2,
                title: 'Art & Culture',
                details: '4 Subtopics • 120 XP Available',
                topics: [
                    { title: 'Indian Architecture', subtopics: 0, xp: 30 }
                ]
            }
        ]
    },
    'Geography': {
        id: 'Geography',
        title: 'Geography',
        priority: 'Medium',
        description: 'Physical, Social, and Economic Geography of India and the World.',
        completion: 20,
        color: 'text-green-600',
        chapters: [
            {
                id: 1,
                title: 'Physical Geography',
                details: '5 Subtopics • 150 XP Available',
                topics: [
                    { title: 'Geomorphology', subtopics: 0, xp: 30 },
                    { title: 'Climatology', subtopics: 0, xp: 30 }
                ]
            }
        ]
    },
    'Economy': {
        id: 'Economy',
        title: 'Economy',
        priority: 'High',
        description: 'Indian Economy, Budgeting, Macro-economics and Development.',
        completion: 10,
        color: 'text-blue-600',
        chapters: [
            {
                id: 1,
                title: 'National Income Accounting',
                details: '3 Subtopics • 90 XP Available',
                topics: [
                    { title: 'GDP, GNP, NDP', subtopics: 0, xp: 30 }
                ]
            }
        ]
    },
    'Environment': {
        id: 'Environment',
        title: 'Environment',
        priority: 'High',
        description: 'Ecology, Biodiversity, Climate Change and Conservation.',
        completion: 5,
        color: 'text-emerald-600',
        chapters: [
            {
                id: 1,
                title: 'Ecology',
                details: '4 Subtopics • 120 XP Available',
                topics: [
                    { title: 'Ecosystem Functions', subtopics: 0, xp: 30 }
                ]
            }
        ]
    },
    'Science & Tech': {
        id: 'Science & Tech',
        title: 'Science & Tech',
        priority: 'Medium',
        description: 'Recent developments in potential technologies.',
        completion: 0,
        color: 'text-purple-600',
        chapters: [
            {
                id: 1,
                title: 'Space Technology',
                details: '3 Subtopics • 90 XP Available',
                topics: [
                    { title: 'ISRO Missions', subtopics: 0, xp: 30 }
                ]
            }
        ]
    }
};
