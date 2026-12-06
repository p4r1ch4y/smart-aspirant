# A2UI in Smart Aspirant

> Last verified against the code: 2026-12-06.

Surfaces are described as A2UI v1.0 messages and drawn by `@a2ui/react` with components from our
own catalog (`urn:smart-aspirant:a2ui:catalog:aspirant:v1`). Spec and docs: https://a2ui.org

| Surface | Builder | Page |
|---|---|---|
| Home | `surfaces/home.ts` | `/dashboard` (`components/home/`) |
| Explore | `surfaces/explore.ts` | `/explore` (`components/explore/`) |
| Tour | `surfaces/intro.ts` | sheet on Home (first visit) and `/explore?tour=1` |
| Page action | `surfaces/pageAction.ts` + `featureActions.ts` | Videos, Saved, Study techniques, Roadmap |

Catalog (`catalog/`): basic A2UI components plus ContinueCard, FeatureTile, ResourceTile, StatChip,
SectionHeader, TileGrid, Stack, SplitLayout, IntroSlide, IntroCarousel. Taps go to
`actions.ts` (allowlisted routes and links only); page-only actions are handled by the page first.

## Rules

- Import A2UI only through `@/a2ui`. Nothing else in the app imports `@a2ui/*`. Both packages are
  0.x and pinned to exact versions in `package.json`.
- Every message batch goes through `checkMessages` (`validate.ts`) before the processor sees it.
- A surface is never the only way to reach a feature: `A2uiSurfaceView` requires a native `fallback`.
- Load surfaces with `next/dynamic` and `ssr: false` (see `sandbox/A2uiSandboxLoader.tsx`) so the
  renderer stays out of every other route.
- Build a surface once its data has settled (`useSurface({ enabled })`) and pass a `pending`
  placeholder shaped like the result. Rebuilding while IndexedDB reads arrive one by one cost
  2+ s of render time and a layout shift above 1.0 before this was fixed (2026-12-06).
- AI personalisation (`surfaces/arrangement.ts`): Gemini only picks ids (toolkit features, side
  section order); our builder makes the surface. System instruction separate from the user turn,
  usage summary is counts and flags only, output sanitised, nothing stored on failure.

## Spike findings (Task 1, @a2ui/react and @a2ui/web_core 0.17.0)

| Check | Result |
|---|---|
| React 19.2, Next 16.5 (webpack), static prerender, PWA build | Works. `npm run build` passes. |
| Renders in jsdom with React 19 and reports a button tap | Works (`tests/unit/a2uiRender.test.ts`). |
| Bundle size | One lazy chunk, 594 KB raw, 158 KB gzipped (renderer, lit, zod 3, markdown-it). It is in no page's initial HTML. Re-measure after Task 2; if it matters on a slow phone, trim Markdown and unused basic components. |
| Unknown component names | The processor accepts them and fails only at render. `validate.ts` rejects them first. |
| Functions | A surface may call any catalog function, including `openUrl`. `validate.ts` allows pure formatters only. Links go through the action allowlist (Task 3). |
| Basic `Text` | Only `caption` and `body` variants, no headings. Our catalog supplies the typography (Task 2). |
| zod | The packages need zod 3.25 and each nests its own copy. The app uses zod 4. Do not pass app zod 4 schemas into A2UI. Task 2 must import `zod/v3` or the nested copy for catalog schemas. |
| Decision gate | Passed. No in-house renderer is needed. |

## Measured on 2026-12-06 (production build, Lighthouse mobile, returning user)

| | Home cold | Home warm | Settings warm (no A2UI) |
|---|---|---|---|
| Performance | 57 | 77 | 87 |
| LCP | 3.0 s | 1.8 s | 1.7 s |
| TBT | 2.2 s | 1.0 s | 0.5 s |
| CLS | 0.20 | 0 | 0 |

Renderer chunk: 158 KB gzipped, loaded only on A2UI pages. axe (WCAG 2.2 AA): no violations on
Home, Explore, Videos, Saved, Study techniques, Roadmap, Settings and the tour, light and dark.
Phone script: start a session, open Videos, open Saved, open the tour: 1 tap each; Planner: 2.
Offline reload of Home works once the service worker is in control.
