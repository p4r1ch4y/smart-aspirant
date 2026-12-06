# Smart Aspirant UI blueprint

> **Last verified against the code: 2026-12-06.** Written 2026-11-15; sections 2, 4, 5 and 6 were corrected on 2026-12-06 for the A2UI redesign (`src/a2ui/`). Before relying on a line, check it is not older than the code it describes (`git log -1 --format=%cs -- <path>`).

Source of truth for every screen. Derived from the original Stitch design
(`stitch_aspirant_dashboard/aspirant_dashboard_1/code.html`: brand blue `#1387ec`,
Public Sans, dark surfaces `#101a22` / `#1c2630`) and the existing tokens in
`src/app/globals.css:3-38`, then extended for phone, tablet and desktop use.

## 1. Who and where

Aspirants study for hours a day on whatever is at hand: a phone on the commute,
an iPad or Android tablet at the desk (often in landscape with a keyboard), a
laptop or PC. Every screen must work at all of these with touch or mouse.

## 2. Breakpoints and shell

| Width | Typical device | Navigation | Content |
|---|---|---|---|
| < 640 px | phone | **bottom tab bar** (5 tabs) + top app bar | 1 column, 16 px side padding |
| 640-1023 px | iPad / tablet portrait, small laptop | **navigation rail** (72 px, icon + label) | 2 columns, 24 px padding |
| 1024-1279 px | tablet landscape, laptop | rail | 2-3 columns |
| >= 1280 px | desktop | **full sidebar** (256 px) | 3 columns, max width 1280 px |

- Primary destinations (tab bar, rail, top of sidebar), in thumb order: **Today, Syllabus, Focus (centre, raised), Explore, Saved** (`/library`). Source of truth: `src/components/shell/navConfig.ts`.
- Secondary, grouped Plan / Learn / Study better / App: Planner, Exams, Roadmap, Resources, Videos, Study techniques, Settings, Disclaimer. Phones reach them from the **Explore** tab (no More button); the rail opens a More sheet; the sidebar lists them. The avatar opens an account sheet (Settings, Exams, Planner, Disclaimer, Log out).
- Top app bar: active exam switcher chip (exam name + days left), search (>= 1024 px only), avatar.
- Layout uses `min-h-dvh` (dynamic viewport), never `h-screen` + `overflow-hidden` on `body`.
- iPhone notch / home indicator: `viewport-fit=cover`; bottom bar adds `env(safe-area-inset-bottom)`.

## 3. Touch and input rules

- Every interactive element is at least **44 x 44 px**; list rows at least 56 px; 8 px minimum gap between targets.
- Form inputs use 16 px text on phones (stops iOS zoom-on-focus).
- Nothing important is hover-only. Hover styles go inside `@media (hover: hover)`.
- Visible `focus-visible` ring on everything (iPad and PC keyboards).
- Dialogs: **bottom sheet on phones**, centered dialog from 640 px. Close by button, Esc, and backdrop.
- No `alert()` / `confirm()`; use toasts and dialogs.
- Respect `prefers-reduced-motion` (no confetti or slide animations when set).

## 4. Tokens

Colours are CSS variables mapped into Tailwind v4 `@theme`. Light and dark are both first-class;
default follows the system, with a Light / Dark / System switch. Accent stays user-selectable.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-primary` | `#0e6fc9` | `#3b9cf2` | brand, primary buttons, active nav (light value deepened from the Stitch `#1387ec` so blue text on every light surface and white text on blue pass AA; 2026-12-06) |
| `--color-bg` | `#f6f7f8` | `#0e1720` | app background |
| `--color-surface` | `#ffffff` | `#17222d` | cards, sheets |
| `--color-surface-2` | `#f1f4f7` | `#1f2c38` | inset areas, hover |
| `--color-border` | `#e3e8ee` | `#2a3846` | card and input borders |
| `--color-text` | `#0f172a` | `#e8eef4` | body text |
| `--color-muted` | `#5b6b7c` | `#93a4b5` | secondary text |
| `--color-success` | `#16a34a` | `#22c55e` | done, streaks |
| `--color-warning` | `#d97706` | `#f59e0b` | due soon, unverified data |
| `--color-danger` | `#dc2626` | `#f87171` | destructive, overdue |

- Radius: 12 px controls, 16 px cards, 24 px sheets. Spacing on a 4 px grid.
- Type (Public Sans, already self-hosted via `next/font`): display 28/34 phone, 36/42 from 1024 px;
  title 20/28; body 16/24; small 14/20; caption 12/16. Numbers in countdowns use tabular figures.
- Icons: Material Symbols (already used everywhere), 24 px in nav, 20 px inline.
- Elevation: borders first; one soft shadow for floating sheets only.

## 5. Component contracts (`src/design-kit/ui/`; A2UI surface components in `src/a2ui/catalog/`)

| Component | Contract |
|---|---|
| `Button` | variants primary / secondary / ghost / danger; sizes `md` (44 px) and `lg` (52 px, main call to action on phones); `loading` state; icon optional |
| `IconButton` | 44 x 44, required `aria-label` |
| `Card` | surface + border + 16 px radius; padding 16 px phone, 20 px from 640 px; optional header with title and one action |
| `Chip` / `Segmented` | 36 px min height inside 44 px hit area; used for exam switcher and filters |
| `Sheet` | bottom sheet < 640 px, dialog >= 640 px; focus trap; Esc closes |
| `ListRow` | full-row tap target, 56 px min, leading icon, trailing chevron or control |
| `ProgressRing` / `ProgressBar` | value 0-100 with accessible label |
| `EmptyState` | icon, one sentence, one primary action |
| `Toast` | bottom on phone, top-right on desktop, auto-dismiss 4 s, `role="status"` |

## 6. Screen skeletons

**Today / Home** (`/dashboard`, A2UI surface `src/a2ui/surfaces/home.ts`)
- Phone: one-line greeting; Continue (the one next step) docked above the tab bar; Your toolkit (Study techniques, Videos, Roadmap, Saved); pinned or popular resources; Today (minutes, streak, countdown, plan progress); "What can this app do?" tour tile.
- From 1024 px: two columns, Continue and toolkit left (2/3), resources, today and tour right (1/3). Below 1024 px the columns stack in the phone order.
- Feature pages (Videos, Saved, Study techniques) dock their one main action the same way; Roadmap keeps it inline because the map fills the screen.
- Old Today screen (`src/components/today/`) remains the fallback when a surface fails to validate or render.

**Planner** (`/adaptive-tracker`, title "Planner", `src/components/planner/`; plain React on the design kit, added 2026-12-06)
- A `Segmented` control (Today, Week, Backlog) kept in `?view=`. No exam: Today shows an EmptyState linking to /welcome, custom tasks still work.
- Today: 3 to 5 cards (due reviews, your tasks, one new topic) built by `buildToday`, no overdue colour; check button and row menu are 44 px; the menu opens a native `<dialog>` Sheet (Done, Later, Move to backlog, Add to today, Edit). The one next step is docked with `PageAction` (action `startFocus`). Locked tasks show "Waiting for X" and cannot be completed.
- Sheets: Confidence (1 to 5 after Done), "Behind today?" (offline Simplify, optional Ask AI), Add or edit task (local parser first, AI only on tap, shown as a proposal), Daily time, End day.
- Today also has a "Why this list?" chip: a Sheet with an offline explanation and an AI note on tap (`WhySheet`).
- Week (updated 2026-12-06): next 7 days with counts and minutes, pace line (needs an exam date, else a link to /exams), **Activity** card (Heatmap of the last 8 weeks, Monday first, 4 intensity levels by minutes, 44 px day buttons that open a day Sheet; "Days" tree, newest first, subjects under each day, 14 days then "Show more"; subject filter), **Calendar** card (Export today / this week as .ics), "Import a timetable" row (AI proposal Sheet), link to /roadmap, More (habits; courses with Attended / Missed for today, once per day, Undo, and a monthly attendance calendar Sheet).
- AI controls use `AiGate`: with a key, the button plus "Runs only when you tap. Sends ... Your key stays in this browser."; without a key, a row linking to Settings.
- Phone overlays: toasts and the tip card sit above the tab bar and the docked Next-up bar (`--bottom-nav-h`, `--dock-h` on the root).
- Backlog: Add to today, edit, delete with an inline Undo bar.
- Rules: tokens only, light and dark, reduced motion respected, no drag-only actions.
**Exams** (`/exams`): my targets (reorder, set date, remove) above a catalog grouped by family
(UPSC, SSC, Banking and insurance, Railways, State PSC: research). Adding opens a sheet.

**Syllabus** (`/syllabus`): stage tabs, then paper, then expandable topic rows with a 3-state
status (not started, in progress, done) and confidence; "Study this topic" opens the hand-off sheet.
An overlap filter shows topics shared across targets.

**Focus** (`/tracker`): big timer, subject/topic picker from the active exam, manual log, today's sessions.

## 7. Anti-patterns (do not do)

- Hardcoded exam names, dates, user names or demo data in components.
- `h-screen` + `overflow-hidden` on `body`; fixed pixel heights for content.
- Hover-only actions, icon-only buttons without `aria-label`, targets under 44 px.
- Third-party scripts or images from other origins (fonts and icons are self-hosted or bundled).
- New one-off colours: use the tokens above.
- Features that compete with free services (in-app tutor, notebook, chatbot); link out instead.
