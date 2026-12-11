# 🌿 Garden

Garden is a zen-inspired browser extension that helps you stay on track and at ease by letting you manage a block list of websites.
<p align="center">
  <img width="400" height="400" alt="image" src="https://github.com/user-attachments/assets/86575272-701c-47a4-8d99-9d8fe14ed7e6" />
</p>

<img width="1270" height="673" alt="image" src="https://github.com/user-attachments/assets/d2fe2370-964c-4d6f-8e0d-46cd0f3e3bc4" />
<img width="1353" height="635" alt="image" src="https://github.com/user-attachments/assets/1086a9a8-ffe5-4baf-8ddf-5fd185bb9c99" />


## Why Garden is different

Most site blockers are built around productivity, output and hustle, and many lock features behind a paywall. Garden starts from a different place:

- **People block sites for many reasons.** Making room for a new hobby, stepping away from a habit or addiction, reshaping a routine, or yes, focusing on work. Garden doesn't assume which one; you decide how to use it.
- **Every feature is free.** Funneling people toward a paid tier is not a goal.
- **Set it and leave it.** Once your settings are in place, Garden stays quiet. No widgets demanding attention, no streaks to maintain.

## Browser support

- Chrome and Chromium-based browsers (Manifest V3)
- Firefox
- Safari is planned, via Apple's web extension converter

## Getting started

Requires Node 22 and [pnpm](https://pnpm.io).

```sh
pnpm install          # also runs `wxt prepare` to generate types
pnpm dev              # Chrome, with hot reload
pnpm dev:firefox      # Firefox, with hot reload
pnpm storybook        # component playground at http://localhost:6006
```

### Build and package

```sh
pnpm build            # Chrome → .output/chrome-mv3
pnpm build:firefox    # Firefox → .output/firefox-mv2
pnpm zip              # store-ready zip (add :firefox for Firefox)
pnpm compile          # type-check only
pnpm lint             # Biome linter (pnpm lint:fix to auto-fix)
pnpm format           # Biome formatter: format every file (pnpm format:check to only check)
pnpm build-storybook  # static Storybook → storybook-static/
pnpm test:unit        # unit tests for lib/ and scripts/ (the *.test.ts files), in Node
pnpm test:stories     # run every story as a test (first: pnpm exec playwright install chromium)
pnpm test             # both
```

### Formatting

Code is linted and formatted with [Biome](https://biomejs.dev), configured in `biome.jsonc`: spaces, single quotes and a 100-character line. CI fails a PR whose files aren't formatted, so run `pnpm format` before pushing, or better, let your editor format on save:

- **VS Code / Cursor:** install the [Biome extension](https://marketplace.visualstudio.com/items?itemName=biomejs.biome), then in your settings set `"editor.defaultFormatter": "biomejs.biome"` and `"editor.formatOnSave": true`.
- **JetBrains (WebStorm, IntelliJ):** install the [Biome plugin](https://plugins.jetbrains.com/plugin/22761-biome), then turn on formatting on save in its settings.
- **Other editors:** see [Biome's editor integrations](https://biomejs.dev/guides/editors/first-party-extensions/); use the project's `node_modules/.bin/biome` so it's the same version as CI.
- **Claude Code:** `.claude/settings.json` has a hook that runs Biome on every file Claude writes or edits, so its changes arrive formatted.

`assets/tokens.css` is left out (see `biome.jsonc`): the Semantic tokens story parses it one declaration per line, and checks its format instead.

To load a build manually, open `chrome://extensions` (enable Developer mode, then "Load unpacked") or `about:debugging#/runtime/this-firefox` in Firefox and pick the folder under `.output/`.

## Project structure

```
entrypoints/
  background.ts      service worker: block list + interception (plain TS)
  popup/             toolbar popup (React)
  blocked/           page shown in place of a blocked site (React)
lib/                 shared, framework-free logic (block list, URL matching)
components/          React components (pages only), one folder each:
  base/              agnostic to the app, e.g. Modal
    Text/            Text.tsx, Text.css, Text.stories.tsx, index.ts
  app/               built for Garden's features, e.g. ScheduleModal
wxt.config.ts        manifest and build config
biome.jsonc          lint and format rules, including the framework boundary
scripts/biome-plugins/  custom lint rules for promises Biome can't see, with their test
```

Built with [WXT](https://wxt.dev), which generates the right manifest for each browser from one codebase. The extension's own pages use React; the background and any content scripts stay plain TypeScript so React never ships into other sites. Biome enforces that boundary.

## Roadmap

Milestones are named after herbs.

| Milestone      | Focus                                                  |
| -------------- | ------------------------------------------------------ |
| **Zaatar**     | Align on identity: colors, mood, themes, fonts         |
| **Arugula**    | Functional extension: block list and site interception |
| **Basil**      | Polish and joy: a cohesive experience                  |
| **Coriander**  | Publish to the Chrome Web Store and Firefox Add-ons    |
| **Damiana**    | Real-world suggestions: hikes, museums, events         |
| **Eucalyptus** | An optional donation link (e.g. Ko-fi)                 |
