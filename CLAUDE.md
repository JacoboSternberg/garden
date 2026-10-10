# Garden: context for Claude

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
- WXT auto-imports `defineBackground`, `browser`, `storage`, etc. Types are generated into `.wxt/` by `pnpm install` / `wxt prepare`.
- No UI framework yet; plain TS + HTML + CSS. Revisit only if UI complexity demands it.
- Add manifest permissions only when a feature needs them, and keep them minimal.

Commands: `pnpm dev`, `pnpm dev:firefox`, `pnpm build`, `pnpm build:firefox`, `pnpm compile`.

## Milestones (Linear)

Zaatar (identity) → Arugula (functional: block list + intercept) → Basil (polish) → Cilantro (site-specific partial blocking, e.g. YouTube) → Damiana (real-world activity suggestions) → Eucalyptus (donation link).

## Visual identity (from the moodboard)

- Direction: always nature inspired; greens, earth tones, rocky slate. Imagery: zen rock gardens, koi ponds, terraced tea fields, olive groves, mountain trails, potted herbs, watercolor landscapes.
- Typography: serif, book-like Google Fonts (Garamond/Baskerville-style). The final font choice is not yet recorded in the repo.
- Palette: still being chosen (GAR-10). Candidate palettes on the moodboard:
  - Nature 1: `#3E652F` `#585F67` `#8A856E` `#94C9A9` `#C6ECAE`
  - Light greens: `#F5F4EA` `#D7E6C7` `#A9CFA0` `#6EA07A` `#2E5A4A`
  - Zen rock: `#56710C` `#566C98` `#4B804F` `#110C09` `#6A4416`
  - Garden 1 (no hex labels): near-black green, pale sage, grey-sage, dark olive, leaf green
- Tone of voice: short, gentle, reflective. The moodboard collects zen-style quotes that could appear on the blocked screen.

Don't hard-code colors or fonts until the palette and font are settled; put them in CSS custom properties when they are.
