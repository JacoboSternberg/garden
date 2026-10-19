Garden is a website blocker for Chrome and Firefox that feels like stepping into a garden, not hitting a wall. People block sites for many reasons: a new hobby, a habit they want to loosen, a routine change, focus. Never assume which. Everything is free, and once it is set up, Garden stays quiet.

## Principles

- **Not a productivity tool by default.** Never write hustle or output language: no "crush", "boost", "stay on track", "productive".
- **Everything is free.** No "pro" badges, locked states or upsells in any design.
- **Quiet once configured.** Don't design streaks, nudges, counters or notifications. A screen the person didn't open shouldn't call for attention.
- **Calm, not punitive.** The blocked screen is a resting garden: a soft ground, a short line, room to breathe. No warnings, red or shaming.

## Voice

Short, gentle, reflective. Use sentence case everywhere except the `overline` style. Speak to the person as "you" and to their block list as "your garden". Use no emoji and no exclamation marks.

- The blocked screen: overline "Garden", then display "Resting for now".
- Empty states: "Plant your garden", "Add some sites to get started."
- Status: "Your garden is resting", "Every site is open for now.", "Three sites are set aside for now".
- Errors say what happened without blame: "That doesn’t look like a website address."
- Caution is a question, not an alarm: "Remove social.site from your garden?"

Sites are "set aside", gardens "rest" and "wake". Use "block" only where precision matters, such as settings labels.

## Color

- Use only the semantic tokens (`bg-*`, `text-*`, `border-*`, `accent*`, `info*`, `caution*`, `calm`, `glow*`, `focus-ring`). The scales (`lichen-*`, `sage-*`, `leaf-*`, `bark-*`, `slate-*`, `ceramic-*`, `lantern-*`, `glaze-*`) are base values for those tokens, never for components.
- Garden follows the browser's light or dark mode. Every semantic token has both values, so a design that uses tokens works in both. Check both.
- Ground: `bg-canvas` behind everything, `bg-surface` for cards and the popup body, `bg-sunken` for inputs and wells.
- Text: `text-primary` for headings and body, `text-secondary` for supporting copy, `text-muted` for hints and placeholders. Never use `text-disabled` for copy you want read.
- `accent` fills the one primary action in a view, with `text-on-accent` on it. `accent-vivid` is for the switch when on and growth marks, always with `accent-vivid-ink` on it.
- `caution` marks removing or ending something early. It is warm bark, not red: nothing in Garden is an error state shouted in red.
- `info` (slate) is for schedules and times. `bg-calm` with `calm` is the resting state.
- `glow` and `glow-halo` are decorative washes, such as the resting card's halo. Never put text meaning in them.
- Every focusable gets a 2px `focus-ring` outline at a 2px offset.
- Text holds 4.5:1 on the grounds its token note names, in both modes. Control edges (`border-control`) and icons hold 3:1.

## Type

- Three faces: EB Garamond (`font-display`) for display and titles, Aleo (`font-interface`) for the interface, JetBrains Mono (`font-technical`) for technical labels.
- Use the type styles, never ad hoc sizes: `display` once per screen (the blocked-screen headline), `title-1` to `title-3` for page, section and card titles, `body` for UI text, `body-lg` for the blocked-screen quote, `body-sm` for banners and compact buttons, `label` for field labels, `caption` for fine print, `overline` for eyebrows, `code` for URL patterns, `numeric` for timers.
- Weights stay at 400 and 500 (600 only for banner titles). Nothing is set below 12px.
- In code, set text with the `Text` component's `variant`.

## Spacing and layout

- Space comes from the `space-*` scale (multiples of 0.25rem, plus `space-0_5` and `space-1_5`). Don't use values between steps.
- The popup is 380px wide.
- Corners come from the `radius-*` scale, never literal radii. Larger things get rounder corners: `radius-xl` (14px) for cards, menus and block banners; `radius-md` (10px) for buttons, fields, menu options and inline banners; `radius-sm`, `radius-lg` and `radius-xs` for compact, large and link buttons; `radius-full` for pills and circles such as the switch.
- Leave room. A calm screen has fewer things on it, not smaller ones.

## Iconography

- Icons are Tabler's outline set at a 1.6 stroke (1.8 for check, plus and ×), 18px by default, in the text color. Use the `Icon` component with Tabler's names (`clock`, `leaf`, `info-circle`…). Only the bundled names render.
- Icons are decorative: the words beside them carry the meaning. An icon-only button needs an `aria-label`.
- No emoji, no inline hand-drawn icons.

## Logo

- A painted sprout in two variants: sage for light mode, slate night for dark. Never both on one surface. The `Logo` component shows the right one for the mode.
- Keep it at 32px or larger: the brushwork turns to mush below that.

## Imagery and motion

- Always nature inspired: zen rock gardens, koi ponds, terraced tea fields, olive groves, mountain trails, potted herbs, watercolor landscapes.
- Motion soothes and never demands attention: short fades and eases (around 120 to 160ms for controls). Every animation has a still fallback under `prefers-reduced-motion`.
