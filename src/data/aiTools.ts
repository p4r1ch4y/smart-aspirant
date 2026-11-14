
export interface Tool {
    id: number;
    name: string;
    description: string;
    url: string;
}

export interface ToolCategory {
    title: string;
    tools: Tool[];
}

export interface ToolSection {
    title: string;
    description: string;
    theme: 'blue' | 'emerald' | 'violet';
    categories: ToolCategory[];
}

export const AI_TOOLS_DATA: ToolSection[] = [
    {
        title: "Tech Students (1-30)",
        description: "Coding, Data Science, and Dev Productivity",
        theme: "blue",
        categories: [
            {
                title: "Coding & Programming",
                tools: [
                    { id: 1, name: "ChatGPT", description: "Coding help, logic building, debugging, and concept explanation", url: "https://chat.openai.com" },
                    { id: 2, name: "GitHub Copilot", description: "AI pair programmer that suggests code while typing", url: "https://github.com/features/copilot" },
                    { id: 3, name: "Replit", description: "Online coding, run and test programs in browser", url: "https://replit.com" },
                    { id: 4, name: "AskCodi", description: "Converts natural language into code", url: "https://www.askcodi.com" },
                    { id: 5, name: "Codeium", description: "Free AI code completion tool", url: "https://codeium.com" },
                    { id: 6, name: "Tabnine", description: "AI-powered code suggestions for faster development", url: "https://www.tabnine.com" },
                    { id: 7, name: "DeepCode", description: "Finds bugs and security issues in code", url: "https://www.deepcode.ai" },
                    { id: 8, name: "Cursor AI", description: "AI-based code editor that understands full projects", url: "https://cursor.sh" },
                    { id: 9, name: "CodiumAI", description: "Automatically generates unit test cases", url: "https://www.codium.ai" },
                    { id: 10, name: "Stack Overflow AI", description: "AI-powered answers for programming doubts", url: "https://stackoverflow.ai" }
                ]
            },
            {
                title: "AI, Data Science & ML",
                tools: [
                    { id: 11, name: "Google AI Studio", description: "Build and test AI models", url: "https://aistudio.google.com" },
                    { id: 12, name: "Hugging Face", description: "AI models, datasets, and NLP tools", url: "https://huggingface.co" },
                    { id: 13, name: "Kaggle", description: "Data science practice and competitions", url: "https://www.kaggle.com" },
                    { id: 14, name: "PyCaret", description: "Low-code machine learning library", url: "https://pycaret.org" },
                    { id: 15, name: "AutoML", description: "Builds ML models without heavy coding", url: "https://cloud.google.com/automl" },
                    { id: 16, name: "RapidMiner", description: "Drag-and-drop data analysis tool", url: "https://rapidminer.com" },
                    { id: 17, name: "KNIME", description: "Visual analytics and data workflows", url: "https://www.knime.com" },
                    { id: 18, name: "Orange", description: "Beginner-friendly ML and data visualization", url: "https://orangedatamining.com" },
                    { id: 19, name: "BigML", description: "Predictive machine learning platform", url: "https://bigml.com" },
                    { id: 20, name: "DataRobot", description: "Automated machine learning for enterprises", url: "https://www.datarobot.com" }
                ]
            },
            {
                title: "Tech Productivity & Dev Tools",
                tools: [
                    { id: 21, name: "Notion AI", description: "Technical notes, documentation, and planning", url: "https://www.notion.so" },
                    { id: 22, name: "ClickUp AI", description: "Task and project management for developers", url: "https://clickup.com" },
                    { id: 23, name: "Bardeen AI", description: "Automates repetitive workflows", url: "https://www.bardeen.ai" },
                    { id: 24, name: "Zapier AI", description: "Connects apps and automates tasks", url: "https://zapier.com" },
                    { id: 25, name: "Postman AI", description: "API testing and development assistant", url: "https://www.postman.com" },
                    { id: 26, name: "Docker", description: "App deployment using containers", url: "https://www.docker.com" },
                    { id: 27, name: "AWS AI Tools", description: "Cloud computing and AI services", url: "https://aws.amazon.com/ai" },
                    { id: 28, name: "Azure AI", description: "Microsoft cloud AI tools", url: "https://azure.microsoft.com/ai" },
                    { id: 29, name: "Vercel", description: "Deploy web applications easily", url: "https://vercel.com" },
                    { id: 30, name: "Supabase", description: "Backend-as-a-service for developers", url: "https://supabase.com" }
                ]
            }
        ]
    },
    {
        title: "Non-Tech Students (31-70)",
        description: "Study, Writing, Design, and Career",
        theme: "emerald",
        categories: [
            {
                title: "Study, Notes & Learning",
                tools: [
                    { id: 31, name: "Google Gemini", description: "Subject explanations and study help", url: "https://gemini.google.com" },
                    { id: 32, name: "Perplexity AI", description: "Research-based AI answers", url: "https://www.perplexity.ai" },
                    { id: 33, name: "NotebookLM", description: "Summarizes PDFs and notes", url: "https://notebooklm.google" },
                    { id: 34, name: "Grammarly", description: "Grammar, clarity, and tone improvement", url: "https://www.grammarly.com" },
                    { id: 35, name: "QuillBot", description: "Paraphrasing and rewriting tool", url: "https://quillbot.com" },
                    { id: 36, name: "Wolfram Alpha", description: "Math and science problem solver", url: "https://www.wolframalpha.com" },
                    { id: 37, name: "Otter.ai", description: "Converts lectures to text notes", url: "https://otter.ai" },
                    { id: 38, name: "Speechify", description: "Converts text to audio", url: "https://speechify.com" },
                    { id: 39, name: "Elicit", description: "Research paper summarization", url: "https://elicit.org" },
                    { id: 40, name: "Mindgrasp", description: "Notes, flashcards, and quizzes", url: "https://mindgrasp.ai" }
                ]
            },
            {
                title: "Writing, Assignments & Presentations",
                tools: [
                    { id: 41, name: "Canva", description: "Posters, PPTs, designs, assignments", url: "https://www.canva.com" },
                    { id: 42, name: "SlidesAI", description: "Auto-generate presentations", url: "https://slidesai.io" },
                    { id: 43, name: "Gamma", description: "Modern presentations and documents", url: "https://gamma.app" },
                    { id: 44, name: "Beautiful.ai", description: "Smart slide design", url: "https://www.beautiful.ai" },
                    { id: 45, name: "Copy.ai", description: "Content and caption writing", url: "https://www.copy.ai" },
                    { id: 46, name: "Writesonic", description: "Blogs, ads, and articles", url: "https://writesonic.com" },
                    { id: 47, name: "Wordtune", description: "Sentence improvement and rewriting", url: "https://www.wordtune.com" },
                    { id: 48, name: "Jasper", description: "Advanced copywriting tool", url: "https://www.jasper.ai" },
                    { id: 49, name: "Tome", description: "Story-based presentations", url: "https://tome.app" },
                    { id: 50, name: "Notion AI", description: "Notes + writing + planning", url: "https://www.notion.so" }
                ]
            },
            {
                title: "Image, Design & Video",
                tools: [
                    { id: 51, name: "DALL·E", description: "Text-to-image AI", url: "https://openai.com/dall-e" },
                    { id: 52, name: "Midjourney", description: "Cinematic AI image generation", url: "https://www.midjourney.com" },
                    { id: 53, name: "Leonardo AI", description: "High-quality AI visuals", url: "https://leonardo.ai" },
                    { id: 54, name: "Adobe Firefly", description: "AI design tools", url: "https://firefly.adobe.com" },
                    { id: 55, name: "CapCut", description: "Easy video editing for reels", url: "https://www.capcut.com" },
                    { id: 56, name: "Runway", description: "AI video generation and effects", url: "https://runwayml.com" },
                    { id: 57, name: "Pictory", description: "Script to video converter", url: "https://pictory.ai" },
                    { id: 58, name: "Synthesia", description: "AI presenter videos", url: "https://www.synthesia.io" },
                    { id: 59, name: "HeyGen", description: "Talking avatar videos", url: "https://www.heygen.com" },
                    { id: 60, name: "VEED AI", description: "Online video editing", url: "https://www.veed.io" }
                ]
            },
            {
                title: "Career, Resume & Interview",
                tools: [
                    { id: 61, name: "Kickresume", description: "AI resume builder", url: "https://www.kickresume.com" },
                    { id: 62, name: "Resume Worded", description: "ATS resume optimization", url: "https://resumeworded.com" },
                    { id: 63, name: "Zety", description: "Resume and cover letter builder", url: "https://zety.com" },
                    { id: 64, name: "LinkedIn AI", description: "Profile optimization", url: "https://www.linkedin.com" },
                    { id: 65, name: "Interview Warmup", description: "Practice interview questions", url: "https://grow.google/interview-warmup" },
                    { id: 66, name: "Pramp", description: "Mock interview practice", url: "https://www.pramp.com" },
                    { id: 67, name: "Jobscan", description: "Resume vs job matching", url: "https://www.jobscan.co" },
                    { id: 68, name: "CoverDoc.ai", description: "AI cover letter generator", url: "https://coverdoc.ai" },
                    { id: 69, name: "Skillroads", description: "Career path guidance", url: "https://skillroads.com" },
                    { id: 70, name: "Mock Interview AI", description: "AI-based interview practice", url: "https://mockinterview.ai" }
                ]
            }
        ]
    },
    {
        title: "Extra AI Tools (71-100)",
        description: "Specialized utilities",
        theme: "violet",
        categories: [
            {
                title: "Everything Else",
                tools: [
                    { id: 71, name: "Claude", description: "Long, detailed reasoning and writing", url: "https://claude.ai" },
                    { id: 72, name: "Grok AI", description: "Real-time AI assistant", url: "https://grok.x.ai" },
                    { id: 73, name: "Character AI", description: "Chat with AI characters", url: "https://character.ai" },
                    { id: 74, name: "DeepL", description: "Best AI translator", url: "https://www.deepl.com" },
                    { id: 75, name: "Krisp AI", description: "Removes background noise", url: "https://krisp.ai" },
                    { id: 76, name: "Lumen5", description: "Blog to video converter", url: "https://lumen5.com" },
                    { id: 77, name: "Fotor AI", description: "AI photo editing", url: "https://www.fotor.com" },
                    { id: 78, name: "Remove.bg", description: "Removes image background", url: "https://www.remove.bg" },
                    { id: 79, name: "AutoDraw", description: "AI drawing tool", url: "https://www.autodraw.com" },
                    { id: 80, name: "Cleanup Pictures", description: "Removes objects from photos", url: "https://cleanup.pictures" },
                    { id: 81, name: "Suno AI", description: "AI music generation", url: "https://suno.ai" },
                    { id: 82, name: "Murf AI", description: "AI voiceovers", url: "https://murf.ai" },
                    { id: 83, name: "ElevenLabs", description: "Realistic AI voices", url: "https://elevenlabs.io" },
                    { id: 84, name: "Descript", description: "Audio and video editing with text", url: "https://www.descript.com" },
                    { id: 85, name: "Taskade AI", description: "Task and team productivity", url: "https://www.taskade.com" },
                    { id: 86, name: "Poe AI", description: "Multiple AI chatbots in one place", url: "https://poe.com" },
                    { id: 87, name: "PromptHero", description: "Prompt marketplace", url: "https://prompthero.com" },
                    { id: 88, name: "Uizard", description: "UI design from text", url: "https://uizard.io" },
                    { id: 89, name: "Durable AI", description: "Website builder", url: "https://durable.co" },
                    { id: 90, name: "Framer AI", description: "Website design with AI", url: "https://www.framer.com" },
                    { id: 91, name: "Looka", description: "AI logo and branding", url: "https://looka.com" },
                    { id: 92, name: "WordAI", description: "Content rewriting tool", url: "https://wordai.com" },
                    { id: 93, name: "TextCortex", description: "AI writing assistant", url: "https://textcortex.com" },
                    { id: 94, name: "Simplified AI", description: "Design + content creation", url: "https://simplified.com" },
                    { id: 95, name: "Writescream", description: "Marketing content generator", url: "https://writescream.com" },
                    { id: 96, name: "Rytr", description: "AI writing assistant", url: "https://rytr.me" },
                    { id: 97, name: "NeuralText", description: "SEO and content optimization", url: "https://neuraltext.com" },
                    { id: 98, name: "AI Dungeon", description: "AI storytelling and creativity", url: "https://aidungeon.io" },
                    { id: 99, name: "Tome AI", description: "AI storytelling presentations", url: "https://tome.app" },
                    { id: 100, name: "AIxploria", description: "Directory of AI tools", url: "https://www.aixploria.com" }
                ]
            }
        ]
    }
];
