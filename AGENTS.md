# Garden: context for agents

Garden is a zen-inspired website blocker for Chrome and Firefox (Safari later). Personal project by Jacobo Sternberg.

## Sources of truth

- Objective: Notion page "Garden" (Projects): https://app.notion.com/p/3f5a7b92480680c6b195d437968bcb65
- Work tracking: Linear project "Garden", team key `GAR`: https://linear.app/jacobo-sternberg/project/garden-extension-cda4a962c1e2
- Design: FigJam moodboard: https://www.figma.com/board/WmN2mzNpyIv7uK4JM8l3QI/Garden-Moodboard
- Figma folder: https://www.figma.com/files/team/1690825283735094623/folder/668796386

Reference Linear issue IDs (e.g. `GAR-12`) in branch names, commits and PRs.

## Product principles

These should guide every feature and copy decision:

1. **Not a productivity tool by default.** Users block sites for many reasons (a new hobby, addiction, routine change, focus). Never assume the reason; avoid hustle/output language.
2. **Everything is free.** No paywalls, upsells or "pro" gating.
3. **Quiet once configured.** After setup, don't push widgets, streaks, nudges or notifications at the user.
4. **Calm, not punitive.** The blocked-site screen should feel like stepping into a garden, not hitting a wall.

## Tech stack

- [WXT](https://wxt.dev) (v0.21) for cross-browser builds; Manifest V3 for Chrome.
- TypeScript 7 (native `tsc`), strict mode. pnpm. Node 22+.
  - TS 7.0 has no programmatic API, so the `typescript` package is aliased to TS 6 (`@typescript/typescript6`) for tooling that needs it (WXT, Storybook, react-docgen-typescript), and TS 7 is installed as `@typescript/native` and provides `tsc`. Drop the alias once TS 7.1 ships its API and that tooling supports it.
- WXT auto-imports `defineBackground`, `browser`, `storage`, etc. Types are generated into `.wxt/` by `pnpm install` / `wxt prepare`.
- Add manifest permissions only when a feature needs them, and keep them minimal.

Commands: `pnpm dev`, `pnpm dev:firefox`, `pnpm build`, `pnpm build:firefox`, `pnpm compile`, `pnpm lint`, `pnpm format`, `pnpm format:check`, `pnpm storybook`, `pnpm build-storybook`, `pnpm test`, `pnpm test:unit`, `pnpm test:stories`, `pnpm design:build`.

## Architecture

- **React (19.3+) for the extension's own pages only:** `entrypoints/popup/` and `entrypoints/blocked/`. React components live in `components/`, one folder per component named after it: `components/base/Text/` holds `Text.tsx`, its `Text.css` if it has styles, `Text.stories.tsx`, and an `index.ts` that re-exports it, so pages import `@/components/base/Text`. Follow this for every new component.
- **Components split by what they know about the app.** `components/base/` holds components agnostic to it: no knowledge of sites, schedules or block lists, and no Garden-specific copy (`Modal`). `components/app/` holds components built for Garden's features, usually by combining base ones (`ScheduleModal`). App components can import base ones, but never the reverse, which Biome enforces, stories included. Published Design System paths stay flat, `components/<Name>/`, wherever a component sits in the repo.
- **Storybook is the component playground.** Every component gets a `*.stories.tsx` in its folder covering its states (empty, error, long content), with `play` functions for interactions. Stories take their title from their folder, so they don't set `title`: the sidebar groups them as Foundations (the token stories in `assets/`), Primitives (the building blocks Box, Icon, Stack and Text, listed in `.storybook/main.ts`), Base (the rest of `components/base/`) and App (`components/app/`). A global decorator (`.storybook/canvas.ts`) paints every story on `--bg-canvas` with padding, in story view and on Docs pages, so stories don't wrap themselves in a ground; they adjust it with the `canvas` parameter (`maxWidth`, `padding`, `centered`). `pnpm test:stories` runs every story as a test in headless Chromium (Vitest + Playwright): it must render, its `play` function must pass, and it must have no accessibility violations. Components stay props-driven (no storage or `browser` calls), so stories need no extension context; the pages wire them to storage. Stories that exist only to run `play` checks (keyboard, escape, undo flows) get `tags: ['test-only', '!autodocs']`: they stay in the sidebar and in `pnpm test:stories`, but the docs pages and the Design System cards skip them. The build reads the tag from the story's source, so a story that spreads another (`{ ...Open, globals }`) must list its own tags. Stories that show a state, light or dark, stay untagged. Storybook's **Theme** toolbar previews the light or dark color tokens (or follows the browser); a story can pin one with `globals: { theme: 'dark' }` so its test also checks dark-mode contrast.
- **Plain TypeScript everywhere else:** `entrypoints/background.ts` and any content scripts (`*.content.ts`, e.g. the future YouTube script). Content scripts run inside other sites, so they must stay small; no React.
- **`lib/` is shared and framework-free:** block-list types, storage definitions, URL matching. Pages, background and content scripts all import from it, so rules live in one place.
- **`lib/` is unit-tested with Vitest:** each module gets a `*.test.ts` beside it (`lib/blocklist.test.ts`), run in Node by the `unit` project in `vitest.config.ts` (`pnpm test:unit`). WXT's Vitest plugin provides the auto-imports, and `fakeBrowser` from `wxt/testing/fake-browser` stands in for storage and other extension APIs; reset it in `beforeEach`. Import `describe`, `it` and `expect` from `vitest`; there are no globals. `pnpm test` runs the unit and story tests together.
- **Extension storage is the bridge** between contexts. The popup writes settings; background and content scripts watch storage and react. Avoid direct coupling between pages and scripts.
- **The Design System artifact mirrors the code** (https://claude.ai/artifact/YKcBmHY1Kvv6WzmwhUx2dE). `pnpm design:build` (`scripts/design-system/`) writes its files into `.design-system/project/`: `tokens.json` from `assets/*.css` and `Text.css`, a `tokens.css` that designs load (both themes' variables, and `@font-face` rules pointing at the fonts beside it), the fonts and logos, the components bundled with React 19 on `window.Garden`, a live card per component that renders its stories, and props from react-docgen-typescript. Box and Stack are left out. The brand book and cover are hand-written in `scripts/design-system/`. To re-sync, use the `/sync-design-system` skill (`.claude/skills/sync-design-system/`). It builds with `--since` the published hashes, publishes only what changed, and checks for token edits made on the page first. Code flows to the artifact and never back, except token edits made on the page, which come back as a PR to `assets/`.
- Biome enforces the boundaries: `react`, `react-dom` and `components/` imports are errors in `lib/`, the background and content scripts, and `components/app/` imports are errors in `components/base/`.

## Animation

- Prefer the platform: CSS transitions/keyframes, the View Transitions API, and the Web Animations API.
- In React, use `<ViewTransition>` (stable since React 19.3) with `startTransition` for enter/exit and list changes, e.g. removing a site from the block list.
- The exception is toasts (`components/base/ToastStack/`), which use CSS transitions and the Web Animations API: a toast timing out on its own shouldn't start a view transition of the whole page, whose overlay swallows clicks while it runs.
- Motion's React components aren't required; add a library only if the platform can't do it.
- Always respect `prefers-reduced-motion`: every animation needs a still fallback. Motion should soothe, never demand attention.

## Code quality

- [Biome](https://biomejs.dev) lints and formats, configured in `biome.jsonc` and pinned to an exact version, since its nursery rules can change between releases. Key rules: no `any`, no non-null assertions (`!`), no floating or misused promises, `useImportType`, exhaustive `switch`, `===`, and React hooks rules.
- Biome's type inference is its own and partial, so GritQL plugins in `scripts/biome-plugins/` cover what matters most by name: bare `browser.*`, `storage.*` and storage item calls, unawaited `userEvent`, `expect`, `waitFor` and `step` in stories, and inline async callbacks passed to DOM APIs, extension events and React `on*` props. `plugins.test.ts` beside them checks them against bad code, so add a case with any change. Silence one with `// biome-ignore lint/plugin: <why>`.
- They match syntax, so review for what they and `tsc` can't catch. Named async functions passed as callbacks (`onClick={save}`), and concise arrows that return a promise (`onClick={() => save()}`), so call async work with `void` inside a block and handle the error. A promise from your own async function is caught by Biome's `noFloatingPromises`, unless it comes through an `any`. Also watch for `.then()` with no rejection handler, `any` values, objects stringified in templates and deprecated APIs. Stories follow CSF by convention: a default export and PascalCase story names.
- `@ts-expect-error` needs a description, by convention; Biome only bans `@ts-ignore`.
- Silence a rule only with `// biome-ignore <rule>: <why>`; Biome requires the reason.
- Biome formats everything (spaces, single quotes and a 100-character line); a project hook in `.claude/settings.json` formats each file Claude edits. `assets/tokens.css` is left out of formatting because its stories parse it line by line, and so are `SKILL.md` files, whose frontmatter Biome's Markdown formatter alters. Import sorting is off, since CSS import order matters.
- CI runs `compile`, `lint`, `format:check`, `test:unit`, `build`, `build:firefox` and `build-storybook` on every PR, plus `test:stories` when a PR touches what stories render (components, styles, Storybook/Vitest config, dependencies, the workflow; not `lib/`, which its unit tests cover). Extend that path filter in `.github/workflows/ci.yml` if stories gain new dependencies.

## Milestones (Linear)

Zaatar (identity) → Arugula (functional: block list + intercept) → Basil (polish) → Coriander (publish to the Chrome Web Store and Firefox Add-ons) → Damiana (real-world activity suggestions) → Eucalyptus (donation link).

## Visual identity (from the moodboard)

- Direction: always nature inspired; greens, earth tones, rocky slate. Imagery: zen rock gardens, koi ponds, terraced tea fields, olive groves, mountain trails, potted herbs, watercolor landscapes.
- Typography (settled, GAR-22): EB Garamond for display/headings, Aleo for the interface, JetBrains Mono for technical labels. Bundled via Fontsource in `assets/fonts.css`, never loaded from Google Fonts; use the `--font-display`, `--font-interface` and `--font-technical` custom properties, not family names. For text in React, use `components/base/Text/`: one `variant` per style of the type scale (`display`, `title-1`…`title-3`, `body-lg`, `body`, `body-sm`, `label`, `caption`, `overline`, `code`, `numeric`) and `as` for the element, instead of setting font properties by hand.
- Palette (built from Garden 1, GAR-24): design canvas "Garden Color Palette" at https://claude.ai/artifact/TtkRP5E4cEidwxHEb1ecog. Two layers:
  - `assets/colors.css`: base values named by family, never role: the scales `--lichen-*`, `--sage-*`, `--leaf-*`, `--bark-*`, `--slate-*`, plus `--ceramic-*`, `--lantern-*` and the `--glaze-*` darks for dark mode, and `--white`.
  - `assets/tokens.css`: semantic tokens by role (`--bg-*`, `--text-*`, `--border-*`, `--focus-ring`, `--accent*`, `--info*`, `--caution*`, `--glow*`). Light values on `:root`, dark values in `@media (prefers-color-scheme: dark)`; every token is set in both. Components read only these, never `colors.css`.
  - The Foundations/Colors and Foundations/Semantic tokens stories show both files and fail if a story and its stylesheet drift apart.
- Logo (GAR-46): a painted sprout in two variants, sage for light mode and slate night for dark mode, never mixed on one surface. Master SVGs are in `assets/logo/`, extension icons in `public/icon/` (slate night by default; Firefox swaps in `public/icon/light/` on light themes) and store artwork in `store/`. Keep it at 32px or larger in the product. See `assets/logo/README.md`.
- Tone of voice: short, gentle, reflective. The moodboard collects zen-style quotes that could appear on the blocked screen.

- Spacing (GAR-23): `assets/spacing.css` holds one rem scale, `--space-0`…`--space-16`, each step a multiple of 0.25rem, plus two half steps, `--space-0_5` (0.125rem) and `--space-1_5` (0.375rem). For layout in React, use `components/base/Box/` (a general container, flex by default) and `components/base/Stack/` (a vertical or horizontal flex list with `gap`). Both take the steps as `$4` in their padding props (`p`, `p-x`, `p-y`, `p-l`, `p-r`, `p-t`, `p-b`) and margin props (the same with `m`, which also take `auto`), instead of setting padding, margin or gaps by hand. The Foundations/Spacing story fails if the stylesheet and the components' list of steps drift apart.

- Radius (GAR-77): `assets/radius.css` holds one rem scale of corner radii, `--radius-xs` (6px), `--radius-sm` (8px), `--radius-md` (10px), `--radius-lg` (12px) and `--radius-xl` (14px), plus `--radius-full` for pills and circles. Larger things get rounder corners: cards and menus `xl`, buttons and fields `md`. Stylesheets use the tokens, never literal radii; to add a step, add it to both the stylesheet and the Foundations/Radius story's list. That story fails if they drift apart, or if any file in `components/` sets a radius that isn't a `--radius-*` token.

- Icons (GAR-47): [Tabler](https://tabler.io/icons) via `@tabler/icons-react`, drawn with `components/base/Icon/` as `<Icon name="clock" />`, using Tabler's own names. Only the icons listed in `Icon.tsx` are bundled; to use a new one, import its `Icon…` component there and add it under its name. Icon sets the stroke (1.6, or 1.8 for the small marks), hides itself from screen readers and renders 18px; the holder sizes it in its own CSS when it needs another size. Never draw inline `<svg>` icons in components.

Never hard-code hex values in components; use the CSS custom properties, as with the fonts.
