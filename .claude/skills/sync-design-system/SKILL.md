---
name: sync-design-system
description: Sync Garden's Design System artifact with the code. It builds the artifact's files with `pnpm design:build` and publishes only what changed since the last sync. Use when asked to sync, re-sync, update or publish the design system, or after component, token or style changes have merged.
---

# Sync the Design System artifact

The artifact is https://claude.ai/artifact/YKcBmHY1Kvv6WzmwhUx2dE, made from Claude's Design System type. `pnpm design:build` (`scripts/design-system/`) builds its files into `.design-system/project/`. This skill publishes the ones that changed. The code is the source of truth, and the artifact's files are never edited by hand.

Below, `<scratchpad>` is this session's scratchpad directory. Run every step from the repo root.

## 1. Check the source

- Run `git status --porcelain` and `git rev-parse --abbrev-ref HEAD`.
- If the branch isn't `main`, or there are uncommitted changes, say so and ask whether to go ahead. Otherwise the published version will show work that hasn't merged. On `main`, run `git pull` first.

## 2. Read what's published

Read these together, with the Artifact tool's `read` action and the artifact's `url`:

- `path: "project/garden-sync.json"`: the hashes from the last sync and the commit it came from.
- `path: "project/design-system.json"`: the index.
- `path: "project/tokens.json"`.

All three are saved under the scratchpad. Use the saved paths below. If `garden-sync.json` isn't published, the artifact was never synced: build without `--since` and publish every file (step 5).

In the same message, list the artifact's files with the `list` action, `scope: "files"` and the `url`. The Artifact tool refuses to replace a published file this session hasn't read or listed, and listing them is how step 5 can replace them without pulling their contents into the conversation.

Also in the same message, do a plain `read` of the artifact: the `url` alone, with no `path` or `paths`. The publish in step 5 is refused ("You haven't viewed the latest version of this artifact") until the session has viewed the version itself. Reading its files and listing them don't count.

## 3. Look for edits made on the page

People can edit tokens on the artifact's page. Saving there rewrites `tokens.json` and sets the index's `lastChange.via` to `"page"`.

- Compare the published `tokens.json`'s sha256, which the read result reports, with `files["tokens.json"]` in the published `garden-sync.json`.
- Ignore the files the page generates itself (`manifest.json`, `api/…`). They are never in `garden-sync.json`, and the build never touches them. `tokens.css` is the build's, not the page's: it has no "generated from tokens.json" first line, so the page leaves it alone, and a token edit on the page doesn't reach it until the edit is brought into the code.
- If they differ, someone edited tokens on the page. Show the differing tokens (name, value per theme, published vs. built).
- Then stop and ask:
  - **Bring them into the code:** edit `assets/colors.css`, `assets/tokens.css`, `assets/spacing.css` or `assets/radius.css` on a branch for a new GAR issue and open a PR. Re-sync after it merges.
  - **Overwrite:** discard the page edits.
- Never overwrite page edits without that answer.

## 4. Build

```sh
pnpm design:build --since <saved garden-sync.json>
```

The build takes a few seconds. It prints the changed and removed paths, which are also in `.design-system/changes.json`.

- **Nothing changed:** say the artifact is up to date with the commit and stop. Don't publish only to update the recorded commit.
- **Paths removed** (e.g. a deleted component): list them and ask before removing them from the artifact.

## 5. Publish

File contents never go into the conversation. Everything is sent from disk.

1. **Logos and other images.** Upload each changed or new file under `assets/` that isn't text (`.svg`, `.png`…) with `publish`, `url`, `asset: true` and `file_paths`. Note each returned id and the file's size.
2. **The index.** Write `.design-system/project/design-system.json`, starting from the published index read in step 2 and keeping every key you don't change:
   - `lastChange`:
     - `by`: `"Jacobo Sternberg"`
     - `at`: now, from `date -u +%Y-%m-%dT%H:%M:%SZ`
     - `via`: `"GitHub · JacoboSternberg/garden@<short sha>"`
     - `note`: one line on what changed, e.g. `"Re-synced to 1a2b3c4: Button and 2 color tokens changed."`
   - `libraries`: copy from `.design-system/index.json` if the React version changed.
   - `assetGroups.<Group>.files.<name>`: `{ "name", "blob": "<id>", "size", "type" }` for each uploaded file. Add new names to the group's `order`.
3. **One publish** with:
   - `url`
   - `root: "<repo>/.design-system"`
   - `file_path`: the absolute path of `project/design-system.json`
   - `files`: each changed path as `"project/<path>": "project/<path>"`
     - Always include `project/garden-sync.json`.
     - Leave out the images uploaded in step 1.
     - Send `project/components/index.d.ts` as `{ "from": "project/components/index.d.ts", "contentType": "text/plain" }`.
     - Add `"project/<path>": null` for each removal the user approved.
4. **If the publish is refused** because the artifact changed meanwhile: do the plain read again, read the index and the changed files again, list the files again, redo step 3 (page edits) and the index, and publish once more. If it's refused a second time, tell the user and stop.

## 6. Report

In two or three lines: the commit synced, what changed (components, tokens, fonts, logos) and the artifact's link. Mention anything skipped or waiting on the user, such as page edits or removals.
