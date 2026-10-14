# 🌿 Garden

Garden is a zen-inspired browser extension that helps you stay on track and at ease by letting you manage a block list of websites.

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
pnpm lint             # ESLint (pnpm lint:fix to auto-fix)
pnpm format           # Prettier: format every file (pnpm format:check to only check)
pnpm build-storybook  # static Storybook → storybook-static/
pnpm test:stories     # run every story as a test (first: pnpm exec playwright install chromium)
```

### Formatting

Code is formatted with [Prettier](https://prettier.io), using its defaults plus single quotes and a 100-character line (`.prettierrc.json`). CI fails a PR whose files aren't formatted, so run `pnpm format` before pushing, or better, let your editor format on save:

- **VS Code / Cursor:** install the [Prettier extension](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode), then in your settings set `"editor.defaultFormatter": "esbenp.prettier-vscode"` and `"editor.formatOnSave": true`.
- **JetBrains (WebStorm, IntelliJ):** Settings → Languages & Frameworks → JavaScript → Prettier: choose "Automatic Prettier configuration" and tick "Run on save".
- **Other editors:** most have a Prettier plugin; point it at the project's `node_modules/prettier` so it uses the same version as CI.
- **Claude Code:** `.claude/settings.json` has a hook that runs Prettier on every file Claude writes or edits, so its changes arrive formatted.

Commits that only reformat are listed in `.git-blame-ignore-revs`, so blame shows each line's last real change. GitHub's blame view reads it automatically; for `git blame` locally, run once:

```sh
git config blame.ignoreRevsFile .git-blame-ignore-revs
```

`assets/tokens.css` is left out (see `.prettierignore`): the Semantic tokens story parses it one declaration per line, and checks its format instead.

To load a build manually, open `chrome://extensions` (enable Developer mode, then "Load unpacked") or `about:debugging#/runtime/this-firefox` in Firefox and pick the folder under `.output/`.

## Project structure

```
entrypoints/
  background.ts      service worker: block list + interception (plain TS)
  popup/             toolbar popup (React)
  blocked/           page shown in place of a blocked site (React)
lib/                 shared, framework-free logic (block list, URL matching)
components/          React components (pages only), one folder each:
  Text/              Text.tsx, Text.css, Text.stories.tsx, index.ts
wxt.config.ts        manifest and build config
eslint.config.js     lint rules, including the framework boundary
```

Built with [WXT](https://wxt.dev), which generates the right manifest for each browser from one codebase. The extension's own pages use React; the background and any content scripts stay plain TypeScript so React never ships into other sites. ESLint enforces that boundary.

## Roadmap

Milestones are named after herbs.

| Milestone      | Focus                                                    |
| -------------- | -------------------------------------------------------- |
| **Zaatar**     | Align on identity: colors, mood, themes, fonts           |
| **Arugula**    | Functional extension: block list and site interception   |
| **Basil**      | Polish and joy: a cohesive experience                    |
| **Cilantro**   | Site-specific behavior, e.g. partial blocking on YouTube |
| **Damiana**    | Real-world suggestions: hikes, museums, events           |
| **Eucalyptus** | An optional donation link (e.g. Ko-fi)                   |
