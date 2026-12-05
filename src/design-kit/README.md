# Smart Aspirant design kit

Everything that defines how the app looks and behaves on phone, tablet and desktop.
The rules (breakpoints, touch targets, tokens, component contracts, anti-patterns) live in
[docs/design/ui-blueprint.md](../../docs/design/ui-blueprint.md); this folder is their implementation.

| Path | What it holds |
|---|---|
| `tokens.css` | Colour, radius, shadow and motion tokens for light and dark, accent overrides, the `dark:` variant and reduced-motion rules. Imported by `src/app/globals.css`. |
| `theme/` | Light / Dark / System and accent: the pre-paint boot script, `useTheme()`, `ThemeToggle`. Pure logic in `themeCore.ts` (tested in `tests/unit/theme.test.ts`). |
| `ui/` | Components: Button, IconButton, Card, Chip, Segmented, Sheet, ListRow, ProgressBar, ProgressRing, EmptyState, Toast, Icon. Import from `@/design-kit/ui`. |
| `gallery/` | Visual review page for every component and variant, served at `/design`. |
| `src/a2ui/` (outside this folder) | A2UI surfaces built on these tokens; their components and review page (`/design/a2ui`) are described in `src/a2ui/README.md`. |

## Rules of use

- Screens use these components and tokens only; no one-off colours or sizes.
- Every interactive element is at least 44 x 44 px; nothing important is hover-only.
- Buttons on `bg-primary` / `bg-danger` use `text-on-primary` / `text-on-danger` so contrast passes WCAG AA in both modes.
- Check a change on `/design` in light and dark, at phone (390 px), tablet (820 px) and desktop (1280 px) widths, before using it in a screen.
