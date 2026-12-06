# Smart Aspirant: decisions and known issues

The "why" record for this project: decisions with their reason and source, and problems known
but not yet fixed. Code and git answer "what" and "where"; this file answers "why" and "what is
still wrong". Add an entry when a decision is made, not at the end of the work.

Format: `[date] decision — why · source`. Superseded entries move to the end, never deleted.
Indexed in qmd as `smart-aspirant-docs` (search with `qmd search "<terms>" -c smart-aspirant-docs`).

## Decisions

### UI and navigation
- [2026-12-06] **A2UI renders Home, Explore, the tour and page actions; surfaces are built locally, AI is optional** — users without a key must get the full app; a validator (`src/a2ui/validate.ts`) and an action allowlist (`src/a2ui/actions.ts`) gate every surface so an AI-written one is safe · user choice in session, `src/a2ui/README.md`
- [2026-12-06] **Catalog id is a URN (`urn:smart-aspirant:a2ui:catalog:aspirant:v1`), not a URL** — nothing is fetched from it and the link checker flagged the URL form as broken · `src/a2ui/catalogs.ts`
- [2026-12-06] **Phone tab bar: Today, Syllabus, Focus (raised, centre), Explore, Saved; no More button** — one-minute visits need the primary action in thumb reach and every feature within two taps; Planner, Exams, Settings live in Explore and the avatar menu · user approved plan, `src/components/shell/navConfig.ts`
- [2026-12-06] **Home order: next step (docked on phones), toolkit, pinned resources, today's numbers, tour tile; two columns from 1024 px** — the user asked for techniques, videos, roadmap and bookmarks to be visible first · user ("you pick"), `src/a2ui/surfaces/home.ts`
- [2026-12-06] **First-visit tour, four slides, skippable, reopen from Explore** — explain what the companion offers in about 20 seconds · user, `src/a2ui/surfaces/intro.ts`
- [2026-12-06] **Brand blue `#0e6fc9` (was `#0f74d1`)** — blue text failed AA on the background (4.4:1); the new value passes on every light surface and white text on it is 5.1:1 · axe run, `src/design-kit/tokens.css`
- [2026-12-06] **Build a surface only after its data settles, with a placeholder shaped like the result** — rebuilding as IndexedDB reads arrived cost over 2 s of render time and layout shift above 1.0 · Lighthouse, `src/a2ui/useSurface.ts`

### AI
- [2026-12-06] **Every Gemini call: fixed system instruction in code, user text only in a `<user_data>` block with `<` escaped** — prompt injection and jailbreak resistance; covered by `tests/unit/aiPromptSeparation.test.ts` · user rule, `src/services/geminiService.ts` (`systemInstructionOf`, `untrustedData`)
- [2026-12-06] **AI home personalisation picks ids only (four toolkit features, side-section order); the app builds the screen; only counts and flags are sent** — the model cannot add links, text or actions, and no personal text leaves the browser · `src/a2ui/surfaces/arrangement.ts`

### Platform
- [2026-12-06] **IDs via `newId()` (`src/utils/id.ts`), never `crypto.randomUUID` directly** — `randomUUID` exists only on HTTPS or localhost; onboarding broke on a phone over `http://192.168.x.x` · user report, `tests/unit/id.test.ts`
- [2026-12-06] **Install offer: once per device; "Maybe later" or installing hides it for good; Settings keeps "Install app"; it waits for open dialogs to close** — it re-appeared on every load and once showed behind the first-visit tour · user report, `src/utils/installPrompt.ts`, `tests/unit/installPrompt.test.ts`

### Content
- [2026-12-06] **SWAYAM Plus added to resources (category books, marked official, mix of free and paid noted)** — user request; wording from the site's own homepage · `src/data/resources/catalog.json`
- [2026-12-06] **Removed AI tools tome.app (404), writescream.com and neuraltext.com (DNS fails)** — dead links, re-checked twice · `scripts/check-links.mjs`

### Planner rebuild (decided 2026-12-06)
- [2026-12-06] **Full rebuild of the planner as Today / Week / Backlog on the design kit, over the app's shared Dexie data** — research found it outside the design system, hard to use in a minute, and disconnected from syllabus, reviews and Home · user choice ("full rebuild as you recommend"), reports in `.agents/tasks/planner-research-2026-12-06/`
- [2026-12-06] **Today is built deterministically (due reviews, next syllabus topic, user tasks; 3 to 5 cards; daily cap; silent roll-forward; no overdue red) and works fully without an AI key** — scheduling and dates must be correct offline; AI is optional help only (text to task, pasted timetable, a short "why" note; only text to task and the Behind-sheet plan are wired to the UI so far, `aiReadTimetable` and `aiWhyNote` exist in `plannerAi.ts` with tests but have no screen yet), always shown as a proposal · best-practices report §3
- [2026-12-06] **Optimised AI and token use** — one AI call per explicit tap, no background calls, minimal context (topic names and counts, never notes), low or no thinking for quick calls (task parsing), cache the last result, fail fast on 429 instead of trying every model · user ("work with optimized ai and token usage"), functional-gaps report §2
- [2026-12-06] **Recommendations applied where the user did not choose separately** (change any of them): fix the End Day dead end and the model list as part of the rebuild; merge the planner's Roadmap tab into `/roadmap`; finishing a task uses the existing Focus timer instead of a separate Study Mode; Done stays a one-tap shortcut; pinned model ids first with `*-latest` aliases as backup; habits move to a "More" area of the Week view (course attendance was NOT carried over: see the 2026-12-06 correction under Known issues); XP/achievements, the daily quote, the spoken briefing, "Sync Chain" and "Backup to Drive" are dropped (real export stays in Settings) · assistant recommendation, user accepted "as you recommend"

- [2026-12-06] **Planner data lives in Dexie `version(3)`: tables `plannerTasks`, `plannerDays`, `habits`, `courses`, all with updatedAt/deletedAt and soft delete; backups carry them as optional arrays so old backups still restore** · `src/db/db.ts`, `src/db/plannerRepo.ts`
- [2026-12-06] **Derived Today cards are not stored**: keys `r:<examId>:<topicId>` (review) and `n:<examId>:<topicId>` (next new topic); Skip adds the key to `plannerDays.dismissed`, Done updates topic progress and adds it to `doneKeys`. Home and the planner use the same builder (`useTodayPlan`) so they agree · `src/domain/planner/today.ts`
- [2026-12-06] **Today is plain React on the design kit, not an A2UI surface**; only the docked Next-task card uses `PageAction`. The `startTask` A2UI action keeps its name and now opens `/tracker` with exam, topic and a 25 minute preset · `src/components/planner/`, `src/a2ui/actions.ts`
- [2026-12-06] **A task counts as unlocked when its dependencies are done or skipped; dependency lists are sanitised (self references, unknown ids, cycles dropped) for stored and AI-made tasks** · `src/domain/planner/tasks.ts`
- [2026-12-06] **Legacy planner blob is migrated once into Dexie (flag `migration.plannerV2`) and never deleted**; history tasks that were not completed become `skipped`. Daily time is `settings` key `planner.dailyMinutes`, default from weekly hours else 2 h · `src/db/migratePlanner.ts`
- [2026-12-06] **Old planner screens, Onboarding, Landing, XP/achievements, StudyMode and the Roadmap tab were removed; TrackerContext stays for videos, notes, profile, roadmap and auth** · commit 99e43dd
- [2026-12-06] **Model list is `gemini-3.1-flash-lite`, `gemini-3-flash-preview`, `gemini-flash-latest`, `gemini-flash-lite-latest`; a 429 stops after one request, 404 and 5xx try the next model; quick calls use a thinking option** · `src/services/geminiService.ts`
- [2026-12-06] **Live probe results (8 calls, 2026-12-06)**: `thinkingLevel` MINIMAL on `gemini-3.1-flash-lite` gave 0 thought tokens; LOW was accepted by `gemini-3.1-flash-lite`, `gemini-3-flash-preview` and `gemini-flash-latest`; `thinkingBudget: 0` on `gemini-flash-latest` returned 429 (quota), so that form is unverified and is only used for `gemini-2*` ids; task parsing resolved "tomorrow" correctly; plan and timetable replies were valid JSON using only pack ids · FEAT-002 probes
## Known issues (not fixed yet)
- [2026-12-06] **Planner rebuild dropped the working "export today to calendar (.ics)" button without a decision** — `src/utils/calendar.ts` and its tests remain but nothing calls them; found in post-run review · `git grep handleExportCalendar 099d4f6`
- [2026-12-06] **(fixed in the rebuild: removed from the list) `gemini-2.5-flash` in `MODEL_CANDIDATES` returned 404 "no longer available to new users"**; `gemini-3.1-flash-lite` and `gemini-3-flash-preview` work on the user's key · live probe
- [2026-12-06] **Google Search grounding returns 429 (quota) on the user's key for every model**, so exam research falls back to a draft without sources (the app says so) · live probe
- [2026-12-06] **Home first load (uncached, mobile Lighthouse) scores 57; LCP 3.0 s** — goal was content under 1 s; the A2UI chunk is 158 KB gzipped · `src/a2ui/README.md`
- [2026-12-06] **One unexplained test failure in one full run, not reproduced in 19 more runs**; the failing test's name was not captured
- [2026-12-06] **Exam short name cut at 24 characters** ("RPSC RAS (Rajasthan Stat") and the "Try spaced repetition" tip can overlap open sheets · AI research screenshot
- [2026-12-06] **`src/components/chat/GlobalChat.tsx` is dead code** (nothing renders it) · `docs/enhancement-plan.md` status note

- [2026-12-06] **Gemini structured output guarantees valid JSON, not correct values; `minLength`, `maxLength`, `uniqueItems` are ignored** — so every reply must still pass the app's own validators · aistudio.google.com/docs/structured-output (fetched by research agent)
- [2026-12-06] **`*-latest` model aliases are swapped with about 2 weeks' notice; `gemini-2.5-flash` is limited to past users; free-tier limits are per project, reset at midnight Pacific; free-tier prompts may be used to improve Google products** — keep one fixed model name plus the aliases and record the default model with a check date · aistudio.google.com/docs/models, /deprecations, /rate-limits, /pricing (fetched by research agent)

- [2026-12-06] **Fixed by the rebuild** (the next 5 lines describe the old planner): dark-only layout, hardcoded palette, End Day dead end, locked tasks completable, habit grid without today, fake Sync Chain
- [2026-12-06] **Planner (`/adaptive-tracker`) was outside the design system**: dark-only (`Layout.tsx` forces slate, so light mode is broken), 881 hardcoded palette classes, own Button and 8 hand-made modals without dialog roles or Esc, tasks start about 1,500 px down on a phone, every task button is under 44 px, axe colour-contrast fails on every screen plus two critical label failures, "Sync Chain" is a placeholder, task reorder is drag-only (no touch or keyboard), locked tasks can still be marked Done · `.agents/tasks/planner-research-2026-12-06/ui-ux.md`

- [2026-12-06] **P0: after "End Day" the planner can never make a new plan** — `handleEndDay` sets `currentDayPlan` to null and Generate Plan, Simplify and Add task all return early on null; only onboarding builds a plan. Also no day rollover: an open plan stays yesterday's · `Dashboard.tsx:1053,613,681,732,913`, `TrackerContext.tsx:294`
- [2026-12-06] **"Built for another model" is a minor cause**: the original used `gemini-3-pro-preview`/`gemini-2.5-flash`, a 1,024-token thinking budget, mock fallbacks and a build-time key; the port fixed most of that. Remaining: dead/flaky ids in `MODEL_CANDIDATES`, thinking control deleted for every call (task parse takes 5 s, roadmap 10 s), and a 429 burns all four candidates. All 5 planner AI calls passed live on `gemini-flash-latest` · `.agents/tasks/planner-research-2026-12-06/functional-gaps.md` §2
- [2026-12-06] **Most planner breakage is app logic**: roadmap never advances (`DONE` never set), confidence chips are never read, AI dependency indices can self/cycle-block tasks, Recovery deletes backlog items blindly, habit grid omits today, planner theme settings are never applied, "Backup to Drive" and "Sync Chain" are fake, planner state lives in one localStorage blob and does not update topic progress or spaced reviews · same report §1, §3, §5

- [2026-12-06] **Correction: course attendance was removed in the planner rebuild** (widget, `CourseCalendarModal`, absences feeding recovery); Courses keep name and schedule only. Re-add a minimal attendance log only if the user asks · rebuild review
- [2026-12-06] **`aiReadTimetable` and `aiWhyNote` have no UI caller yet** (tested only); tap-only by design to keep token use low · rebuild review
- [2026-12-06] **While a toast is showing it covers the tab bar and axe reports a target-size issue** (low priority) · rebuild report
## In progress
- [2026-12-06] **Planner redesign**: three research reports (functional gaps and model compatibility, UI/UX, best practices) under `.agents/tasks/planner-research-2026-12-06/`; findings get summarised here and decisions recorded once the user chooses a direction. Best-practices report done: recommends a deterministic, generated "Today" list (due reviews, next syllabus topic, user tasks; 3 to 5 cards; silent roll-forward; no overdue red) with AI only for text-to-structure and optional suggestions. UI/UX report done: recommends rebuilding as Today / Week / Backlog with the design kit and one docked next-task card (option A), or a restyle in place (B), or an A2UI surface (C). Functional-gaps report done; all three reports in. User decided 2026-12-06 (see Planner rebuild above); rebuild in progress on branch `feat/planner-rebuild`.

## Superseded
- (none yet)
