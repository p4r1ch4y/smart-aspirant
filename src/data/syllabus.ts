export interface SyllabusSection {
    title: string;
    description?: string;
    items?: string[];
    subSections?: SyllabusSection[];
    table?: {
        headers: string[];
        rows: string[][];
        caption?: string;
    };
}

export const EXAM_PATTERN: SyllabusSection[] = [
    {
        title: "UPSC CSE 2026 Exam Pattern",
        description: "Overview of the three stages of the Civil Services Examination.",
        subSections: [
            {
                title: "Stage 1: Prelims (Objective)",
                table: {
                    headers: ["Paper", "Duration", "Marks", "Questions", "Negative Marking"],
                    rows: [
                        ["Paper I (GS)", "2 hrs", "200", "100", "1/3rd (0.66)"],
                        ["Paper II (CSAT)", "2 hrs", "200", "80", "1/3rd (0.83)"]
                    ],
                    caption: "Note: CSAT is qualifying (33% required). Merit is based only on Paper I."
                }
            },
            {
                title: "Stage 2: Mains (Subjective)",
                description: "9 Papers | Total 1750 Marks",
                table: {
                    headers: ["Paper", "Subject", "Marks"],
                    rows: [
                        ["Paper A", "Indian Language (Qualifying)", "300"],
                        ["Paper B", "English (Qualifying)", "300"],
                        ["Paper I", "Essay", "250"],
                        ["Paper II", "GS I (History, Geography, Society)", "250"],
                        ["Paper III", "GS II (Polity, Governance, IR)", "250"],
                        ["Paper IV", "GS III (Economy, Sci-Tech, Env)", "250"],
                        ["Paper V", "GS IV (Ethics)", "250"],
                        ["Paper VI & VII", "Optional Subject (2 Papers)", "500"]
                    ]
                }
            },
            {
                title: "Stage 3: Interview",
                items: ["Personality Test: 275 Marks", "Grand Total: 2025 Marks"]
            }
        ]
    }
];

export const SYLLABUS_PRELIMS: SyllabusSection[] = [
    {
        title: "GS Paper I (200 Marks)",
        items: [
            "Current events of national and international importance.",
            "History of India and Indian National Movement.",
            "Indian and World Geography – Physical, Social, Economic Geography of India and the World.",
            "Indian Polity and Governance – Constitution, Political System, Panchayati Raj, Public Policy, Rights Issues, etc.",
            "Economic and Social Development – Sustainable Development, Poverty, Inclusion, Demographics, Social Sector Initiatives, etc.",
            "General issues on Environmental ecology, Bio-diversity and Climate Change – that do not require subject specialization.",
            "General Science."
        ]
    },
    {
        title: "GS Paper II - CSAT (200 Marks)",
        items: [
            "Comprehension",
            "Interpersonal skills including communication skills",
            "Logical reasoning and analytical ability",
            "Decision making and problem solving",
            "General mental ability",
            "Basic numeracy (numbers and their relations, orders of magnitude, etc.) (Class X level)",
            "Data interpretation (charts, graphs, tables, data sufficiency etc. — Class X level)"
        ]
    }
];

export const SYLLABUS_MAINS: SyllabusSection[] = [
    {
        title: "GS Paper I",
        description: "Indian Heritage and Culture, History and Geography of the World and Society",
        items: [
            "Indian Culture – Art Forms, Literature and Architecture from ancient to modern times.",
            "Modern Indian History from mid-18th century – personalities, issues.",
            "The Freedom Struggle – stages and contributors.",
            "Post-independence Consolidation and Reorganization.",
            "History of the World (18th century onwards) – Industrial Revolution, World Wars, Decolonization, Political philosophies.",
            "Salient features of Indian Society, Diversity of India.",
            "Role of Women, Population, Poverty, Urbanization.",
            "Effects of Globalization on Indian society.",
            "Social Empowerment, Communalism, Regionalism & Secularism.",
            "Salient features of World’s Physical Geography.",
            "Distribution of Key Natural Resources (World & India).",
            "Important Geophysical Phenomena (Earthquakes, Tsunami, Volcanoes, Cyclones, etc.)."
        ]
    },
    {
        title: "GS Paper II",
        description: "Governance, Constitution, Polity, Social Justice and International Relations",
        items: [
            "Indian Constitution – Evolution, Features, Amendments, Basic Structure.",
            "Functions of Union and States, Federal Structure challenges.",
            "Separation of Powers, Dispute Redressal Mechanisms.",
            "Comparison of Indian Constitution with other countries.",
            "Parliament and State Legislatures – Structure, Powers, Functions.",
            "Structure of Executive and Judiciary.",
            "Representation of People’s Act.",
            "Constitutional, Statutory, Regulatory and Quasi-judicial Bodies.",
            "Government Policies for Development in various sectors.",
            "Role of NGOs, SHGs, charities, and institutional stakeholders.",
            "Welfare Schemes for Vulnerable Sections.",
            "Issues relating to Health, Education, Human Resources.",
            "Issues relating to Poverty and Hunger.",
            "Governance, Transparency, Accountability, E-governance.",
            "Role of Civil Services in a Democracy.",
            "India and its Neighborhood- Relations.",
            "Bilateral, Regional and Global Groupings.",
            "Effect of Policies of Developed and Developing Countries on India.",
            "Important International Institutions."
        ]
    },
    {
        title: "GS Paper III",
        description: "Technology, Economic Development, Bio-diversity, Environment, Security and Disaster Management",
        items: [
            "Indian Economy – Planning, Resource Mobilization, Growth, Employment.",
            "Inclusive Growth and issues.",
            "Government Budgeting.",
            "Major Crops, Irrigation, Agricultural Marketing, E-technology for farmers.",
            "Farm Subsidies, MSP, PDS, Food Security, Food Processing.",
            "Land Reforms in India.",
            "Effects of Liberalization, Industrial Policy changes.",
            "Infrastructure: Energy, Ports, Roads, Airports, Railways.",
            "Investment Models.",
            "Science and Technology – Developments, Applications, Effects.",
            "Indigenization of Technology, New Technology.",
            "Awareness in IT, Space, Computers, Robotics, Nano-tech, Bio-tech, IPR.",
            "Conservation, Environmental Pollution, EIA.",
            "Disaster and Disaster Management.",
            "Linkages between Development and Extremism.",
            "Internal Security Challenges – Cyber Security, Money Laundering.",
            "Border Area Security Management, Organized Crime & Terrorism.",
            "Security Forces and Agencies."
        ]
    },
    {
        title: "GS Paper IV",
        description: "Ethics, Integrity and Aptitude",
        items: [
            "Ethics and Human Interface.",
            "Attitude: Structure, influence, moral and political attitudes.",
            "Aptitude and Foundational Values for Civil Service.",
            "Emotional Intelligence.",
            "Contributions of Moral Thinkers (India & World).",
            "Public/Civil Service Values and Ethics in Public Administration.",
            "Probity in Governance: Right to Information, Codes of Ethics, Citizen’s Charters, Corruption.",
            "Case Studies on above issues."
        ]
    }
];
