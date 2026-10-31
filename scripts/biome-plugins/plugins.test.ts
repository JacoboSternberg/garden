// Checks the GritQL plugins against bad and good code, so a Biome upgrade that
// changes how they match fails here instead of quietly catching nothing. The code
// lives in strings because real files with these mistakes would fail `pnpm lint`.
import { execFile } from 'node:child_process';
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const REPO = resolve(import.meta.dirname, '../..');

/** Each snippet is one case, written to its own file. */
const FLAGGED = {
  'browser call': 'browser.storage.local.set({ a: 1 });',
  'optional browser call': 'browser.storage?.local.set({ a: 1 });',
  'browser call in a function': 'export function f() { browser.tabs.create({}); }',
  'browser call across lines': 'browser.declarativeNetRequest\n  .updateDynamicRules({});',
  'storage call': "storage.setItem('local:a', 1);",
  'storage item write': 'blockedSites.setValue([]);',
  'storage item read': 'blockedSites.getValue();',
  'storage item on an object': 'items.sites.removeValue();',
  'async arrow in addEventListener': "el.addEventListener('click', async () => { await f(); });",
  'async function in addEventListener':
    "el.addEventListener('click', async function () { await f(); });",
  'async arrow in an extension event': 'browser.alarms.onAlarm.addListener(async () => {});',
  'async arrow in setTimeout': 'setTimeout(async () => { await f(); }, 1);',
};
const FLAGGED_JSX = {
  'async arrow in a React handler': 'export const a = <i onClick={async () => { await f(); }} />;',
};
const FLAGGED_IN_STORIES = {
  'userEvent call': 'export const p = async () => { userEvent.click(a); };',
  'bare expect': 'export const p = async () => { expect(a).toHaveFocus(); };',
  'negated expect': 'export const p = async () => { expect(a).not.toHaveFocus(); };',
  'expect across lines': 'export const p = async () => {\n  expect(\n    a,\n  ).toBe(1);\n};',
  waitFor: 'export const p = async () => { waitFor(() => a); };',
  step: "export const p = async () => { step('a', f); };",
};
const PASSING = {
  'awaited browser call': 'export async function f() { await browser.tabs.create({}); }',
  'voided browser call': 'void browser.tabs.create({});',
  'browser call with then': 'browser.tabs.query({}).then(f, g);',
  'browser call with catch': 'browser.tabs.create({}).catch(f);',
  'returned browser call': 'export function f() { return browser.tabs.create({}); }',
  'browser call as an arrow body': 'export const f = () => browser.tabs.create({});',
  'browser call assigned': 'export const p = browser.tabs.create({});',
  'event listener': 'browser.runtime.onStartup.addListener(f);',
  'synchronous browser calls': "browser.runtime.getURL('a');\nbrowser.runtime.reload();",
  'storage definitions': "storage.defineItem('local:a');\nstorage.watch('local:a', f);",
  'storage item watch': 'blockedSites.watch(f);',
  'storage item awaited': 'export async function f() { await blockedSites.setValue([]); }',
  'another name ending in browser': 'fakeBrowser.reset();',
  'expect outside a story': 'expect(a).toBe(1);',
  'userEvent outside a story': 'userEvent.click(a);',
  'plain callbacks': "el.addEventListener('click', f);\nsetTimeout(() => {}, 1);",
  'async work inside a plain callback':
    "el.addEventListener('click', () => { void run(xs.map(async (x) => x)); });",
  'a call with an async argument elsewhere': 'run(async () => {});',
  suppressed: '// biome-ignore lint/plugin: a reason\nbrowser.tabs.create({});',
};
const PASSING_JSX = {
  'plain React handler': 'export const a = <i onClick={() => { void f(); }} />;',
  'async work inside a plain React handler':
    'export const a = <i onClick={() => { void run(xs.map(async (x) => x)); }} />;',
  'async prop that is not a handler': 'export const a = <i load={async () => {}} />;',
};
const PASSING_IN_STORIES = {
  'awaited userEvent': 'export const p = async () => { await userEvent.click(a); };',
  'awaited expect': 'export const p = async () => { await expect(a).toHaveFocus(); };',
  'expect returned to waitFor':
    'export const p = async () => { await waitFor(() => expect(a).toBe(1)); };',
  'awaited step': "export const p = async () => { await step('a', f); };",
};

/** Case name to the file it's written to. */
function files(cases: Record<string, string>, prefix: string, extension: string) {
  return Object.entries(cases).map(([name, code], index) => ({
    name,
    code,
    file: `${prefix}-${String(index)}.${extension}`,
  }));
}

const groups = {
  flagged: [
    ...files(FLAGGED, 'flagged', 'ts'),
    ...files(FLAGGED_JSX, 'flagged-jsx', 'tsx'),
    ...files(FLAGGED_IN_STORIES, 'flagged-story', 'stories.tsx'),
  ],
  passing: [
    ...files(PASSING, 'passing', 'ts'),
    ...files(PASSING_JSX, 'passing-jsx', 'tsx'),
    ...files(PASSING_IN_STORIES, 'passing-story', 'stories.tsx'),
  ],
};

interface Report {
  diagnostics: { category: string; location: { path: { file: string } | string } }[];
}

const pluginHits = new Map<string, number>();
let directory: string;

// One Biome run over every case, in a temporary project that extends the real
// config, so this also checks how the plugins are registered in biome.jsonc.
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'garden-biome-plugins-'));
  await cp(join(REPO, 'scripts/biome-plugins'), join(directory, 'scripts/biome-plugins'), {
    recursive: true,
    filter: (source) => !source.endsWith('.test.ts'),
  });
  await writeFile(
    join(directory, 'biome.json'),
    JSON.stringify({
      root: true,
      extends: [join(REPO, 'biome.jsonc')],
      vcs: { enabled: false },
    }),
  );
  await Promise.all(
    [...groups.flagged, ...groups.passing].map(({ file, code }) =>
      writeFile(join(directory, file), `${code}\n`),
    ),
  );

  // Biome exits with an error when it finds something, which is the point here.
  const { stdout } = await promisify(execFile)(
    join(REPO, 'node_modules/.bin/biome'),
    ['lint', '.', '--reporter=json', '--max-diagnostics=none'],
    { cwd: directory, maxBuffer: 10 * 1024 * 1024 },
  ).catch((error: unknown) => error as { stdout: string });

  const report = JSON.parse(stdout) as Report;
  for (const { category, location } of report.diagnostics) {
    if (category !== 'plugin') continue;
    const path = typeof location.path === 'string' ? location.path : location.path.file;
    const file = path.split('/').at(-1) ?? path;
    pluginHits.set(file, (pluginHits.get(file) ?? 0) + 1);
  }
});

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe('Biome plugins', () => {
  it.each(groups.flagged)('flag: $name', ({ file }) => {
    expect(pluginHits.get(file)).toBe(1);
  });

  it.each(groups.passing)('allow: $name', ({ file }) => {
    expect(pluginHits.get(file)).toBeUndefined();
  });
});
