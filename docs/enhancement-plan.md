# Smart Aspirant: modernisation and multi-exam plan

> **Status checked 2026-12-06. This plan was written 2026-11-15 and its "What exists today" and
> "Defects" sections describe the code as it was then, not now.** Checked against the code on
> 2026-12-06:
> - Codebase is this repo (`smart-aspirant`), not `stitch_aspirant_dashboard/web-app`.
> - Tests exist (`tests/unit/`, Vitest); the "No tests" line is out of date.
> - Fixed since: D1 (no `NEXT_PUBLIC_GEMINI_API_KEY` in `src/`), D9 (no UX4G script), D10
>   (no hardcoded `2026-05-25`), Dexie storage (`src/db/`).
> - D5: `src/components/chat/GlobalChat.tsx` still exists but nothing renders it (dead code).
> - UI direction moved to the A2UI redesign; see `docs/design/ui-blueprint.md` (corrected
>   2026-12-06) and `src/a2ui/README.md`.
> Re-check any other item against the code (`grep`, `git log -1 --format=%cs -- <path>`) before
> acting on it.

## Context

Smart Aspirant ("Aspirant AI", smartaspirant.vercel.app) is a UPSC-only study planner. Goals:
- support many Indian government exams, with several target exams per aspirant;
- proper login, plus a guest mode with full client-side privacy (browser storage optional);
- optional Google Drive backup and restore;
- AI only where it adds something no free service already does (adaptive planning, exam research), and a hand-off to free tools (Gemini Guided Learning, NotebookLM) for the actual studying;
- user API keys handled securely and transparently: the app tells users plainly that their key never reaches our server;
- cheap self-hosting.

**Product principle (user, 2026-11-15):** this is a hobby project that complements existing free services, not one that competes with them. Anything a free, maintained service already does well (tutoring, source-grounded notebooks, chat) is linked to, not rebuilt. Prefer the option with the least ongoing maintenance.

**Codebase.** The screenshot app is the Next.js 16 project at `/home/scp/Downloads/ideas/stitch_aspirant_dashboard/web-app`. `ideas/upsc-prep-app` is an older Expo scaffold whose features are mostly mocks. This plan upgrades the Next.js app, takes only schema ideas from the Expo app, and retires it. Mobile is covered by the PWA.

## Decisions (user, 2026-11-15)

| Topic | Choice | Consequence |
|---|---|---|
| Hosting | Oracle Always Free VPS | Docker Compose on one Ampere VM |
| Accounts / sync | Self-hosted on the VPS | Small TypeScript API: Hono + Better Auth + SQLite (Drizzle) |
| AI keys | Bring-your-own key only, Gemini only | No AI server; the browser calls Google directly; the key never reaches our server and the UI says so; the app works fully without a key |
| AI scope | Complement, don't compete | AI for planning and exam research only; studying is handed off to Gemini Guided Learning and NotebookLM |
| Exam packs v1 | Built-in: UPSC (CSE, CDS, CAPF, EPFO), SSC (CGL, CHSL, MTS, GD), Banking + Insurance (IBPS PO/Clerk, SBI PO/Clerk, RBI Grade B, LIC AAO), Railways (RRB NTPC, Group D). **State PSCs: user picks any state; the app researches the exam live** (W2a) | Shared topic taxonomy; every pack cites official sources; researched packs carry per-field confidence |

**Why not PocketBase:** it is still pre-1.0 with a single maintainer, and on 2026-10-26 it moved off GitHub to a new host and Go module path. A ~300-line Hono API keeps the stack in one language (TypeScript), shares Zod schemas with the frontend, and tests with the same Vitest setup.

**AWS emulator vs LocalStack:** neither is needed for this stack. If S3-style testing is ever wanted (for example the off-box backup job), use **AWS Emulator** (CC0 licence, no account, Linux deb/rpm; in-memory and testing-only). LocalStack has required an auth token since 2026-03-23, and its free tier is for non-commercial use only.

## What exists today (verified by code read and spot greps)

Stack: Next.js 16.1 App Router (every page renders client-side; no API routes, server actions or middleware), React 19.2, Tailwind v4, `@google/genai`, `@supabase/supabase-js`, `@xyflow/react` + dagre, `@ducanh2912/next-pwa` (forces `--webpack`), `@vercel/analytics`. No tests; `lint` is the only quality script.

Routes `src/app/(main)/`: dashboard, adaptive-tracker, tracker, resources, library, methods, tips, roadmap, videos, settings. State: one `AppState` blob (`src/types/tracker.ts`) in localStorage key `gemini_adaptive_planner_v1` (`src/utils/storage.ts`) held by `src/context/TrackerContext.tsx`; optional whole-blob sync to Supabase table `user_data`. AI: six functions in `src/services/geminiService.ts`.

### Defects and risks

| # | Issue | Evidence |
|---|---|---|
| D1 | **Gemini key shipped to every browser** via `NEXT_PUBLIC_GEMINI_API_KEY` | `src/services/geminiService.ts:6` |
| D2 | Sidebar "Log Out" links to a non-existent `/logout` (404); real sign-out hidden in Settings, leaves local data | `src/components/Sidebar.tsx:77`, `src/components/tracker/DataSettings.tsx:100-106` |
| D3 | Sync gated on `userProfile.email`, not a session; full-state upsert on every change; cloud overwrites local on load | `src/context/TrackerContext.tsx:143-154,175-182` |
| D4 | "Backup to Drive" only downloads a JSON file | `DataSettings.tsx:55-57` |
| D5 | Global chat is a keyword mock with a fake YouTube course | `src/components/chat/GlobalChat.tsx:41-80` |
| D6 | AI failures silently return mock data; no timeouts, retries, input caps | `geminiService.ts` catch blocks |
| D7 | Backup import checks only top-level keys | `src/utils/storage.ts:25-36` |
| D8 | YouTube embed id from raw user input; iframe not sandboxed | `src/components/resources/VideoLearningView.tsx:105-117,174-176` |
| D9 | Third-party script `cdn.ux4g.gov.in` runs in the app origin. **With BYO keys stored in the browser, any third-party script could read them** | `src/app/layout.tsx:35` |
| D10 | Countdown fixed to `2026-05-25`, shows "0 Exam Day!" forever; "Officer Sharma / Pro Plan" and "Good Morning, Aspirant" hardcoded | `src/components/CountdownCard.tsx:5,19`, `src/components/Header.tsx:46-47`, `src/app/(main)/dashboard/page.tsx:17` |
| D11 | Cloud data stored as plaintext JSON; no RLS/schema in repo | `src/services/supabase.ts:75-94` |
| D12 | **All real code uncommitted, no remote** (only the create-next-app commit) | `git log` |
| D13 | Random mock history seeded for every guest and saved (pollutes exports/sync; explains "4 Tasks Done" vs empty Today's Focus) | `TrackerContext.tsx:11-39,135` |
| D14 | Day keys use UTC `toISOString()`; charts use local time; IST entries before 05:30 land on the wrong day | `src/app/(main)/tracker/page.tsx:59`, `TrackerContext.tsx:32,252`, `src/components/tracker/HabitGrid.tsx:40` |
| D15 | Library notes/books and custom topics live only in `useState`; subject progress in `src/data/subjects.ts` is demo data | `src/app/(main)/library/page.tsx:41-52` |
| D16 | Two trackers with disjoint data; adaptive `Dashboard.tsx` is 1703 lines with its own theme system | `src/components/tracker/screens/Dashboard.tsx` |
| D17 | PWA not installable (`manifest.json` icons missing); generated `sw.js`/`workbox-*.js` in `public/`; accent theme applied only on `/settings`; `<html class="dark">` hardcoded | `public/`, `src/app/(main)/settings/page.tsx:30-32`, `src/app/layout.tsx:25` |
| D18 | UPSC hardcoded across ~15 files (branding, subjects, syllabus, roadmap graph, calendar export, library seeds, manifest) | `src/data/syllabus.ts`, `src/data/subjects.ts`, `src/components/roadmap/RoadmapView.tsx:96-132`, `src/components/CalendarExportButton.tsx:15,40,52` |
| D19 | Leftover Vite copy `gemini-adaptive-planner/` inside the app; `@types/*` in runtime deps | `web-app/gemini-adaptive-planner/`, `package.json` |

## Target architecture

```
Oracle Ampere VM (Docker Compose)
  caddy  : TLS (Let's Encrypt), serves static site from ./site, CSP + security headers,
           reverse-proxies /api/* -> api
  api    : Node + Hono + Better Auth + Drizzle/SQLite (volume), sync endpoints
  backup : Litestream -> Oracle Object Storage (S3-compatible, Always Free 20 GB)

Browser (PWA, Next.js static export)
  UI  ->  domain (exam catalog | planner | SRS | practice | notebook)
      ->  repositories -> Dexie (IndexedDB)            [all modes]
      ->  sync engine  -> /api/sync  (E2E-encrypted)   [account mode]
      ->  backup       -> Google Drive appDataFolder   [optional, encrypted]
      ->  AI client    -> generativelanguage.googleapis.com with the user's own key
                          (key stays in this browser; never synced, backed up, or sent to our API)
      ->  hand-off     -> Gemini (Guided Learning), NotebookLM, free official resources
```

Same origin for site and API: cookies stay first-party, no CORS.

## Workstreams

### W1. Privacy modes and local-first storage

| Mode | Data location | Leaves device |
|---|---|---|
| Private session | memory only; export on demand | never |
| Guest (default) | IndexedDB | never |
| Guest + Drive | IndexedDB + encrypted file in Drive `appDataFolder` | ciphertext only |
| Account | IndexedDB + self-hosted sync | ciphertext only |

- Dexie tables: `profile`, `targets`, `examPacks`, `plans`, `tasks`, `sessions` (a real entity, replacing fake COMPLETED tasks), `topicProgress`, `notes`, `library`, `settings`. Every row has `id`, `updatedAt`, `deletedAt`. The AI key is stored separately and is never part of sync, export, or backup (see W5).
- One-time migration from `gemini_adaptive_planner_v1`, dropping seeded mock history (D13); the old key is kept until the user confirms.
- One local-date helper (`YYYY-MM-DD` in the user's timezone) used everywhere (D14).
- Persist Library and custom topics (D15).
- **Vault key:** a random 256-bit AES-GCM key per user, wrapped by a passphrase-derived key (PBKDF2-SHA256, 600k iterations) plus a printable recovery code. It encrypts sync records and Drive backups. The UI warns clearly that a lost passphrase and lost recovery code mean unrecoverable cloud data.
- Export/import keeps working; import is validated with full Zod schemas (D7).
- "Clear this device" in Settings and on sign-out.

### W2. Multi-exam model

Exam packs: JSON in `src/data/exams/<id>.json`, validated by a Zod schema, loaded lazily.

```
Exam { id, name, body, family, languages[],
  stages[] { id, name, papers[] { id, name, marks, durationMin, questions,
             negativeMarking, qualifying, sections[] { id, name, topicRefs[] } } },
  cycles[] { year, stageDates{}, sourceUrl, lastVerified } }
Taxonomy { topics[] { id: "quant.percentages" | "polity.fundamental-rights", name, parent } }
```

- **Shared taxonomy:** one topic tree (GS, Quant, Reasoning, English, General Awareness, Computer, plus exam-specific leaves). Packs reference taxonomy ids, so one study session credits every target that contains the topic, and an "overlap" view shows study-once-for-many topics (for example SSC CGL and IBPS PO quant).
- **User targets[]:** `{ examId, cycleYear, stageFocus, dateOverride?, priority, weeklyHours }`. An exam switcher in the header; dashboard, countdown, syllabus, practice, roadmap, calendar export and branding all read the active target (D18).
- **Countdown:** shows the next stage date of the active cycle; if no date is known it asks the user for one; it never shows a past date as "Exam Day" (D10).
- **Data integrity:** every pack cites an official notification URL and `lastVerified`. Patterns are entered from those sources, never from memory. A pack without a source is flagged "unverified" in the UI.
- **Custom exam builder**, plus "Import syllabus from notification PDF": AI drafts a pack with the user's key, and the user reviews it before saving.
- UPSC CSE pack is built from `src/data/syllabus.ts`, `src/data/subjects.ts` and `upsc_exam_syllabus_structure.md`; the other built-in packs come from official notifications.

#### W2a. Exam Research engine (dynamic packs; user decision 2026-11-15)

State PSCs are **not** hardcoded. The user picks any state and exam (or types any exam name), and the app researches it, like the adaptive planner does for roadmaps. The same engine also refreshes built-in packs when a new cycle is announced, showing a diff for the user to accept.

Pipeline (runs in the browser with the user's own Gemini key; built-in tools run at Google, so there is no CORS problem):
1. **Discover:** Gemini with Google Search grounding finds the latest official notification, syllabus page and exam calendar for the named exam and cycle.
2. **Read:** the Gemini URL context tool reads those official pages and PDFs.
3. **Extract:** a separate structured-output call (no tools) maps the gathered text into the Exam pack schema. Every field carries `sources[]` (URL, title, quoted snippet). Splitting steps 1-2 from step 3 avoids depending on tools and JSON-schema output working together.
4. **Cross-check:** a second, independent grounded query re-asks the key facts (stage dates, papers, marks, negative marking, qualifying rules) and compares them with step 3.
5. **Score and review:** deterministic per-field confidence, then a review screen before anything is saved.

Confidence is computed by the app, not taken from the model's own claim:

| Signal | Weight |
|---|---|
| Value backed by an official domain (`*.gov.in`, `*.nic.in`, or an allowlisted exam-body domain) | 0.45 |
| Quoted snippet actually contains the value (string or number match against fetched text) | 0.25 |
| An independent second source or the cross-check agrees | 0.20 |
| Source belongs to the target cycle (notification year matches) | 0.10 |

Bands: High >= 0.80, Medium 0.50-0.79, Low < 0.50. The review screen lists every field with its band, an "Official" badge on government sources, and clickable sources. Low fields are never auto-accepted: the user must confirm or edit them. Conflicting sources are shown side by side. The saved pack records `researchedAt`, the model id, and per-field confidence, and the dashboard shows a "researched, not curated" label plus a "re-check" button.

- **Registry:** `src/data/exams/registry.json` lists the states and their commission names with the official domain, each entry verified with a source URL. The research engine prefers those domains, and a domain found only by research is shown as unverified.
- **Without an AI key:** state PSC packs fall back to the manual custom-exam builder; the UI explains that research needs a Gemini key (the Google Search and URL context tools are Gemini-only).
- **Storage:** researched packs live in Dexie (`examPacks` table), so they sync and back up like other user data. Sharing researched packs with other users is in "Later".

### W3. Accounts and E2E sync (self-hosted)

- **API** (`server/`): Hono on Node, Better Auth with **Google sign-in** and **passkeys**; email OTP is enabled only when SMTP is configured (Brevo or Resend free tier). Drizzle + SQLite on a Docker volume.
- **Tables:** Better Auth's user/session/account tables; `vault(user_id, wrapped_key, salt, kdf_params)`; `records(user_id, entity, id, ciphertext, iv, client_updated_at, deleted, rev)` where `rev` is a server-assigned monotonic cursor.
- **Endpoints:** `GET /api/sync?since=rev`, `POST /api/sync` (batch upsert, size-capped), `GET/PUT /api/vault`, `DELETE /api/account` (deletes all rows). Every query filters by the session user id. Rate limits on auth (Better Auth built-in) and on sync (per user and per IP).
- **Client sync:** debounced, per record, last-write-wins on `client_updated_at`, tombstones for deletes. The server only ever sees ciphertext (fixes D3, D11).
- **Guest to account upgrade:** the first sign-in uploads local rows; a second device signs in, unlocks the vault with the passphrase, and pulls.
- **Auth UX:** real `/logout` flow ("keep data on this device" or "clear it"); Log Out is hidden in guest mode (D2). The header shows the real name or initials (D10).
- Supabase code and env vars are removed.

### W4. Google Drive backup and restore

- Google Identity Services token client in the browser, scope **`drive.appdata` only** (Google classes it non-sensitive; the app cannot see any other Drive file). This needs a Google Cloud OAuth client ID, which the user creates.
- A backup is a vault-encrypted export in `appDataFolder`, keeping the last N versions; restore lists them by date and offers replace or merge. Optional daily auto-backup when online. Works in guest mode without an account (replaces D4).

### W5. AI (Gemini, user's own key) and hand-off to free tools

**Scope rule:** AI is used only for what is unique to this app. Studying itself is handed off to free, maintained services.

| Keep (unique to us) | Hand off (free services do it better) | Drop |
|---|---|---|
| Adaptive roadmap and daily recalibration (existing six functions, made multi-exam aware) | Topic tutoring: **Gemini Guided Learning** | Mock chat assistant (D5); keep only the natural-language quick-add task |
| Exam Research engine (W2a) and syllabus PDF import | Source-grounded study, summaries, audio overviews: **NotebookLM** | In-app tutor, notebook, current-affairs digest, AI mock tests, mains evaluation |
| Revision scheduling: low-confidence topics get review tasks at spaced intervals (planner logic, works without AI) | Official free material: NCERT, NDL, PIB, PRS, exam-body sites (curated links per exam pack) | Multi-provider layer (Gemini only; one isolated module so another provider could be added later if ever needed) |

**Hand-off flow ("Study this topic"):** on any syllabus topic or task the user picks:
- **Learn in Gemini:** copies a ready-made prompt (exam, paper, topic, the user's level, "use Guided Learning, ask me questions before explaining") to the clipboard and opens gemini.google.com. A URL prefill parameter is used only if Google documents one.
- **Study in NotebookLM:** downloads a small source pack (topic syllabus text, the user's notes, official links) as a Markdown file and opens notebooklm.google.com, with the existing `NotebookLMGuide.tsx` as the how-to.
- **Free resources:** official links from the exam pack.

When the user comes back they log the session in the planner, so the hand-off still counts toward progress and streaks.

**Key security and transparency** (fixes D1, D9):
- The deployed `NEXT_PUBLIC_GEMINI_API_KEY` and all build-time keys are removed. The only key is one the user pastes in.
- **Where it lives:** only in this browser. The user chooses "remember on this device" (IndexedDB) or "this session only" (memory, gone when the tab closes). It is never included in sync, export, Drive backup, logs, or error reports, and the API has no field that could accept it. A unit test asserts that sync and export payloads never contain the key.
- **Where it goes:** only from the browser straight to `generativelanguage.googleapis.com`. The CSP `connect-src` lists only our own origin and the Google endpoints, so the page physically cannot send it anywhere else. With no third-party scripts (UX4G widget removed) and no HTML-injection sinks, no other code on the page can read it.
- **What the user is told,** at key entry, on a `/privacy` page, and as a short line next to every AI button:
  - "Your key stays in this browser. We never see it, and it is never stored on our server."
  - Requests go directly from your browser to Google.
  - Delete the key here at any time, and revoke it in Google AI Studio.
  - Google's free API tier may use prompts to improve its products.
  - **Check it yourself:** open DevTools > Network and you'll see AI calls go only to googleapis.com.
- **Key UX:** masked display (last 4 characters), a "Test key" button (a cheap model-list call), "Delete key", and a tip to create a separate key used only for this app.
- **Hardening:** input caps, `AbortSignal` timeouts, one retry on schema-parse failure, and visible errors instead of silent mock data (D6). Gemini `Type` schemas are converted to Zod for validation of model output.

### W6. UX modernisation

- Merge the two trackers into one **Planner** (Today / Week / Backlog) plus a **Focus session** timer that writes `sessions`; split the 1703-line `Dashboard.tsx` into feature components (D16).
- One theme system: light/dark/system plus accent, applied at boot with no flash; active nav states; time-aware greeting; wire up or remove dead controls (search, notifications, "Adjust Schedule", `href="#"`).
- Accessibility: keyboard focus, contrast, reduced motion, plus an in-app text-size and contrast control (replacing the third-party widget).
- PWA: Serwist (replacing `@ducanh2912/next-pwa`), real icons including maskable, an "update available" prompt, offline fallback; generated files out of `public/` and git (D17).
- Cleanup: delete `gemini-adaptive-planner/`, the duplicate install prompt and `@vercel/analytics`; fix deps (D19). Self-host fonts and icons.

### W7. Hosting on Oracle VPS

- `deploy/`: `docker-compose.yml` (caddy, api, litestream), `Caddyfile` (static site, `/api` proxy, HSTS, CSP, security headers), `deploy.sh` (build static export, rsync `out/` to the VM, `docker compose pull && up -d`).
- VM hardening: SSH keys only, OCI security list and host firewall open only 22/80/443, unattended upgrades, non-root containers, Docker log rotation.
- Backups: Litestream continuous SQLite replication to Oracle Object Storage; restore drill documented and tested.
- Oracle caveats: idle Always Free VMs can be reclaimed (upgrading the account to Pay-As-You-Go exempts it and stays free within Always Free limits); Ampere capacity can be short in Indian regions. A domain is needed for TLS (any cheap domain, optionally with Cloudflare DNS in front).
- Local parity: the same Compose file runs on the laptop.

## Phased delivery

| Phase | Scope | Exit check |
|---|---|---|
| 0. Safety | User rotates the exposed Gemini key; commit and push to a private remote (each needs the user's go-ahead); remove `NEXT_PUBLIC_` key and replace it with a minimal user-key entry in Settings carrying the "your key stays in this browser" notice; remove UX4G script and mock-history seeding; fix Log Out, countdown, header, greeting, UTC dates; Vitest + Playwright + CI skeleton; copy this plan into `docs/` | `npm run build` green; `grep -r AIza .next/` empty; unit tests for date helper and countdown |
| 1. Foundation | Dexie + migration; privacy modes; vault crypto; Zod schemas for state and exam packs; taxonomy; UPSC CSE pack; static export build | existing features run on Dexie; migration and crypto tests pass |
| 2. Multi-exam | Onboarding exam picker, `targets[]`, switcher, overlap view, remaining built-in packs, custom exam builder; Planner/Focus merge | two targets switchable; pack validation in CI |
| 2b. Exam Research | W2a pipeline, confidence scorer, review screen, state registry, PDF import (uses the Gemini module from Phase 0/4) | scorer unit tests on fixed fixtures; one state PSC researched end to end with all High/Medium fields sourced to official domains |
| 3. Accounts, sync, backup | `server/` API, Google sign-in + passkeys, E2E sync, Drive appdata backup/restore | two-browser sync e2e; Drive restore e2e (mocked Google API) |
| 4. AI and hand-off | Full key UX (session-only option, test, delete, `/privacy` page, CSP `connect-src` allowlist); port six functions multi-exam aware; "Study this topic" hand-off to Gemini and NotebookLM; revision scheduling; remove mock chat | test: sync/export payloads never contain the key; error paths visible; Network tab shows AI calls only to googleapis.com |
| 5. Ship | Serwist PWA, CSP, `deploy/` stack on Oracle VM, Litestream, restore drill | Lighthouse PWA pass; deployed smoke test; restore drill passes |
| Later | Hindi UI (i18n), community-shared custom packs | n/a |

Every phase ends with the 7-axis security self-review. Commits and pushes happen only on the user's per-occasion go-ahead.

## Critical files

- **Modify:** `src/context/TrackerContext.tsx` (split into stores over repositories), `src/utils/storage.ts`, `src/services/geminiService.ts` (becomes `src/services/ai/*`), `src/types/tracker.ts`, `src/components/{Sidebar,Header,CountdownCard,StreakCard,ChartCard,LearningList,CalendarExportButton}.tsx`, `src/components/tracker/{DataSettings,AuthModal}.tsx`, `src/components/tracker/screens/Dashboard.tsx` (split), `src/components/chat/GlobalChat.tsx` (removed; quick-add stays), `src/components/resources/{SyllabusView,VideoLearningView}.tsx`, `src/components/roadmap/RoadmapView.tsx`, `src/app/layout.tsx`, `src/app/(main)/*/page.tsx`, `next.config.ts`, `package.json`, `public/manifest.json`.
- **New:** `src/db/` (Dexie schema, migrations, repositories), `src/domain/exam/` (schema, taxonomy, selectors), `src/data/exams/*.json`, `src/services/crypto/vault.ts`, `src/services/sync/`, `src/services/backup/drive.ts`, `src/services/ai/` (Gemini client, key store, prompts, Zod schemas), `src/components/handoff/` (Study-this-topic actions), `src/app/(main)/privacy/page.tsx`, `server/` (Hono API), `deploy/`, `tests/`, `e2e/`, `.github/workflows/ci.yml`.
- **Reuse:** response schemas `geminiService.ts:10-88` (convert to Zod); `recalibrateSchedule` prompt rules; `validateState` pattern in `storage.ts`; `src/utils/calendar.ts` (.ics export); `NotebookLMGuide.tsx`, `ActivityGraph`, `HabitGrid`, `AchievementsModal`; Stitch layouts in `stitch_aspirant_dashboard/{aspirant_dashboard_2,learning_tracker,resource_page}/code.html` for the syllabus tree and tracker; RLS-style owner-only pattern from `upsc-prep-app/supabase-schema.sql:201-268` as the model for API query scoping.

## Verification

- Per phase: `npm run lint && npx tsc --noEmit && npx vitest run && npx playwright test && npm run build`; API: `npx vitest run` in `server/`.
- No secret in the bundle: `grep -rE "AIza|sk-" out/` returns nothing.
- Manual: guest onboarding with two exams; private-session mode leaves IndexedDB empty (DevTools > Application); export, clear, import round-trip; Drive backup then restore in a fresh browser profile; sign in on two browsers and confirm merge and E2E (DB rows are ciphertext: `sqlite3 data.db "select ciphertext from records limit 1"`); AI with a Gemini key in both "remember" and "session only" modes (key gone after tab close); Network tab shows the key only in requests to googleapis.com; hand-off copies the prompt and opens Gemini/NotebookLM; offline reload works; IST midnight edge case for streaks.
- Deploy: `docker compose up` locally, then on the VM; `curl -I` shows CSP/HSTS; Litestream restore drill into a scratch volume.

## Open items (non-blocking, needed before the named phase)

- ~~Which state PSCs to ship~~ Resolved 2026-11-15: none hardcoded; user chooses, the app researches (W2a).
- Verify before Phase 2b: whether the chosen Gemini model allows Google Search + URL context in one call, and what `groundingMetadata` returns for citations.
- Domain name for the VPS and a Google Cloud OAuth client ID (Phase 3).
- SMTP provider if email OTP is wanted (Phase 3, optional).
