
### 1. product vision (keep this in mind)

- primary user: college / cohort / self‑learning student / or even professional  pivoting to new roles or preparing for bar exams or ca exams like big goals juggling classes, side projects, and exam preps, personal works.
- philosophy:  
  - “missed tasks are constraints for optimization, not failures.”  
  - the schedule should forgive, adapt, and guide.  
- key themes: adaptive schedule, forgiving ux, continuous learning roadmap, resource‑aware study sessions, motivation without guilt.

***

### 2. core features to design and implement

#### a) recalibration engine (killer feature)

build the logic and flows for a **recalibration engine** that:

- **inputs:**  
  - backlog: list of missed tasks or classes (with metadata: topic, difficulty, priority, due date).  
  - today’s available hours and energy level.  
  - fixed events for the day (work/school/calendar blocks).  
- **reasoning:**  
  - decide which backlog items to fully recover, partially recover (e.g., summary instead of full lecture), or safely drop.  
  - prioritize prerequisites and critical path topics over optional readings.  
  - trade‑off “new material vs. catch‑up” in a way that keeps long‑term roadmap healthy.  
- **outputs:**  
  - an optimized, human‑readable schedule for today (and optionally the rest of the week) with labeled blocks like:  
    - “15‑min summary review of missed system design lecture; enough to unblock tomorrow’s lab.”  
    - “skip optional reading X today; focus on core topic Y that is a prerequisite.”  
  - a brief explanation of *why* it chose this schedule, in friendly language.

use `gemini-3-pro-preview` for the heavier reasoning (backlog trade‑offs, prerequisite logic, explanation generation) and a lighter, faster model for repeated recalculations and small edits.

#### b) “living” roadmap

design a **dynamic learning roadmap** that evolves over time:

- initial roadmap: generated from goal (e.g., “crack placements in 6 months”, “finish os + dsa”), current level, and availability.  
- every task completion includes:  
  - status (done / skipped / partially done)  
  - confidence rating (1–5)  
- the roadmap should adapt by:  
  - inserting **review blocks** after low‑confidence tasks (e.g., 3 days later → spaced repetition).  
  - skipping or compressing beginner exercises when the user reports high confidence and consistent success.  
- generate logic + data structures for:  
  - how topics, tasks, and review sessions are represented.  
  - how confidence and completion history influence future task generation.

#### c) context‑aware study mode

design a **context‑aware “start focus” mode**:

- when the user starts a study block for topic X, the system should:  
  - fetch or propose **ai‑curated resources** (videos, articles, docs) relevant to that exact topic and level.  
  - open a **quick notes** area where the user can type rough bullet points; the ai can turn them into structured summaries, flashcards, or revision points at the end of the session.  
  - optionally show a short **pre‑focus ritual** (e.g., 30–60 second breathing or micro‑prompt) to help the user enter deep work.  
- at the end of the block:  
  - ask for confidence (1–5), what was covered, and any blockers.  
  - update the roadmap and future schedules accordingly.

***

### 3. user journey to support

design the ux flows and copy for this journey:

1. **landing:**  
   - hook: “the schedule that forgives you.”  
   - one‑liner: planners that break when you miss a task vs. ours, which adapts and recalibrates.

2. **onboarding:**  
   - collect: goals, current level, weekly availability, sample day schedule.  
   - quickly generate the **first roadmap** and **today’s initial plan**.

3. **daily loop:**  
   - **morning briefing:**  
     - summary of yesterday (done / missed), xp or streaks, key gaps.  
   - **strategy selection:**  
     - offer modes like “eat the frog” (backlog first) vs “fresh start” (new topics first); explain the trade‑offs.  
   - **constraints input:**  
     - today’s constraints: “have work 9–5”, “low energy today”, etc.  
   - **schedule generation:**  
     - call the recalibration engine to fill gaps with an optimized plan for the day.

4. **execution:**  
   - focus sessions with timers (pomodoro‑style) and context‑aware assists.  
   - live logging (“done / partially done / skipped” + quick reflection).

5. **recalibration moments:**  
   - when user logs a missed class or an unexpectedly busy day, instantly recompute the rest of the day/week.

***

### 4. technical architecture & constraints

assume this stack:

- **frontend:** react + typescript + tailwind css, targeting web first (later extensible to mobile or can implement pwa plugin).  
- **ai core:**  
  - `gemini-3-pro-preview` for heavy reasoning: roadmap generation, recalibration decisions, explanation text.  
  - `gemini-2.5-flash` (or similar fast model) for lightweight tasks: quick chat, micro‑replans within the day, note polishing.  
- **state & persistence (v1 hackathon scope):**  
  - client‑side state via react state (or zustand) plus `localStorage` for persistence without a full backend.  
  - design it so a backend (supabase / firestore) can be added later without rewriting core logic.  

***

### 5. what you (the ai) should produce

respond in clear, structured sections:

1. **product understanding (bullets):**  
   - restate the product in 3–5 bullets to confirm the concept.  

2. **data models & state shape:**  
   - define types/interfaces for: user_profile, goal, topic, task, backlog_item, schedule_block, roadmap, confidence_log.  
   - show how data is stored client‑side and what would later move to a backend.

3. **reasoning flows & prompt schemas:**  
   - design the prompt structures for:  
     - roadmap_generation,  
     - daily_schedule_generation,  
     - recalibration_engine,  
     - study_session_assistant (resources + notes),  
     - reflection_and_confidence_update.  

4. **ui/ux structure:**  
   - propose the main screens (landing, onboarding, dashboard, day view, focus mode).  
   - suggest component breakdowns using react + tailwind (e.g., `DayPlanCard`, `BacklogPanel`, `FocusSessionPane`, `MorningBriefingBanner`).

5. **example code snippets (typescript + react):**  
   - minimal but realistic examples for:  
     - state shape and initializers,  
     - calling the gemini api for roadmap generation,  
     - a component that shows today’s plan and lets the user mark tasks done/missed,  
     - a “recalibrate” action that recomputes the schedule when tasks are missed.