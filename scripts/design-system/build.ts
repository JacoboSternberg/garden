// pnpm design:build [--since <garden-sync.json>]
//
// Builds the files of Garden's Design System artifact from the code, into
// .design-system/project/ (gitignored): tokens.json and tokens.css from the stylesheets, the
// fonts and logos, a bundle of the components with a live preview of each
// one's stories, and their props as guidelines. Publishing is a separate step
// (Claude's Artifact tool).
//
// Each run also writes project/garden-sync.json, a hash of every file, which is
// published with the rest. Pass the published copy as --since and the script
// lists only the files that changed since then, so a sync sends just those.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { primitives } from '../../.storybook/main.ts';
import { buildBundles } from './bundle.ts';
import { documentComponent } from './docs.ts';
import { buildTokens } from './tokens.ts';

// Layout helpers with nothing to show on their own: the other cards use them.
const excluded = new Set(['Box', 'Stack']);

const root = resolve(import.meta.dirname, '../..');
const outDir = join(root, '.design-system');
const projectDir = join(outDir, 'project');
const syncFile = 'garden-sync.json';

const { values: options } = parseArgs({ options: { since: { type: 'string' } } });

const git = (...args: string[]) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const sha = git('rev-parse', '--short', 'HEAD');
const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
const dirty = git('status', '--porcelain') !== '';
const ref = `${branch}@${sha}${dirty ? ' (with uncommitted changes)' : ''}`;

function write(path: string, contents: string | Buffer): void {
  const target = join(projectDir, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, contents);
}

function copy(from: string, to: string): void {
  const target = join(projectDir, to);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(join(root, from), target);
}

/**
 * A component's showcase stories, in source order. Stories tagged `test-only`
 * exist to run `play` checks, not to show the component, so the cards skip them.
 * The tag is read from the source, so a story that spreads another must list its own.
 */
function storyExports(name: string): string[] {
  const source = readFileSync(join(root, folders[name] ?? '', `${name}.stories.tsx`), 'utf8');
  return source
    .split(/^(?=export const )/m)
    .filter((block) => !/\btags:\s*\[[^\]]*'test-only'/.test(block))
    .map((block) => /^export const (\w+)/.exec(block)?.[1])
    .filter((story): story is string => story !== undefined);
}

/** Storybook's own naming: LongHostname → "Long Hostname". */
const storyName = (exportName: string) => exportName.replace(/([a-z0-9])([A-Z])/g, '$1 $2');

rmSync(projectDir, { recursive: true, force: true });
mkdirSync(join(projectDir, 'fonts'), { recursive: true });

// Each component's source folder. Published paths stay flat, components/<Name>/,
// so where a component sits in the repo doesn't move it in the artifact.
const folders: Record<string, string> = {};
const appComponents = new Set<string>();
for (const directory of ['base', 'app']) {
  for (const name of readdirSync(join(root, 'components', directory))) {
    const folder = `components/${directory}/${name}`;
    if (!statSync(join(root, folder)).isDirectory() || excluded.has(name)) continue;
    folders[name] = folder;
    if (directory === 'app') appComponents.add(name);
  }
}

/** A component's group, as in Storybook's sidebar. */
const groupOf = (name: string) =>
  primitives.includes(name) ? 'Primitives' : appComponents.has(name) ? 'App' : 'Base';
const groupOrder = ['Primitives', 'Base', 'App'];

const components = Object.keys(folders)
  .sort()
  .sort((a, b) => groupOrder.indexOf(groupOf(a)) - groupOrder.indexOf(groupOf(b)));

// Tokens, fonts and logos. The commit goes in garden-sync.json, not here, so
// tokens.json only changes when a token does.
const meta = {
  source: 'github',
  repo: 'JacoboSternberg/garden',
  paths: {
    tokens: [
      'assets/colors.css',
      'assets/tokens.css',
      'assets/spacing.css',
      'assets/radius.css',
      'assets/fonts.css',
    ],
    type: ['components/base/Text/Text.css'],
    fonts: ['@fontsource-variable/* (latin subset)'],
    assets: ['assets/logo/'],
  },
  components: Object.fromEntries(components.map((c) => [c, `${folders[c] ?? ''}/${c}.tsx`])),
};
const { tokens, css: tokensCss, extrasCss, skipped } = buildTokens(root, projectDir, meta);
write('tokens.json', `${JSON.stringify(tokens, null, 2)}\n`);
write('tokens.css', tokensCss);

for (const logo of ['garden-logo-light.svg', 'garden-logo-dark.svg']) {
  copy(`assets/logo/${logo}`, `assets/Logos/${logo}`);
}
copy('scripts/design-system/logos.md', 'assets/Logos/README.md');

// The bundle, React and the stylesheet.
const stories = Object.fromEntries(components.map((name) => [name, storyExports(name)]));
const bundles = await buildBundles(root, join(outDir, 'build'), stories, folders);
const header = { format: 4, namespace: 'Garden', components: components.map((name) => ({ name })) };
write('components/bundle.js', `/* @ds-bundle: ${JSON.stringify(header)} */\n${bundles.bundle.js}`);
// Vite leaves a marker comment at the end of the library's CSS.
const css = bundles.bundle.css.replace(/\/\*\$vite\$:\d+\*\/\s*$/, '');
write('components/bundle.css', `${css}\n${extrasCss}\n`);
write('components/lib/react.js', bundles.react);
write('components/lib/react-dom.js', bundles.reactDom);

// Each component's guidelines, types and preview.
const declarations: string[] = [
  '// Garden components: generated documentation of their props, not the source types.',
  '// The source is components/base/ and components/app/ in JacoboSternberg/garden.',
  "import type { ReactNode } from 'react';",
  '',
];
for (const name of components) {
  const names = (stories[name] ?? []).map(storyName);
  const docs = documentComponent(root, folders[name] ?? '', name, names);
  write(`components/${name}/README.md`, docs.readme);
  declarations.push(docs.declaration);
  const group = groupOf(name);
  const height = Math.min(4000, 96 + names.length * 160);
  write(
    `components/${name}/preview.html`,
    [
      `<!-- @dsCard group="${group}" height=${String(height)} subtitle="${names.join(', ')}" -->`,
      '<!doctype html>',
      '<html>',
      `<head><meta charset="utf-8"><title>${name}: preview</title></head>`,
      '<body>',
      '<div id="root"></div>',
      `<script>window.Garden.mountPreview(document.getElementById('root'), '${name}');</script>`,
      '</body>',
      '</html>',
      '',
    ].join('\n'),
  );
}
write('components/index.d.ts', declarations.join('\n'));

// The brand book and the cover are written by hand, next to this script; how
// to load the system and what wasn't synced are generated.
const consuming = [
  '',
  '## Consuming this system',
  '',
  '- Namespace: `garden`. Install the system in a folder of that name, e.g. `ds/garden/`.',
  '- The components are on `window.Garden` (`Garden.Button`, `Garden.Text`…), from `components/bundle.js`.',
  '- Load, in this order: `tokens.css`, then `components/bundle.css`, then `components/bundle.js`.',
  "- `tokens.css` declares every color, spacing, radius and font variable for both themes, and an `@font-face` for each font in `fonts/`, by its path next to it. Copy `fonts/` with it, and don't add `@font-face` rules of your own.",
  '- React and ReactDOM come from the host page, as `window.React` and `window.ReactDOM`. `components/lib/` holds the React 19 the previews here use; skip it where the host provides React.',
  `- No component needs a provider or anything wrapped around it: ${components.map((name) => `\`${name}\``).join(', ')} work on their own.`,
  '- The theme follows `data-theme="light"` or `data-theme="dark"` on a parent element (light without one). Set it on the ground behind the components, and paint that ground with `bg-canvas` or `bg-surface`.',
];
const notSynced = [
  '',
  '## Not synced',
  '',
  `- ${skipped.map((name) => `\`${name}\``).join(', ')}: gradients, \`transparent\` and display values, which tokens.json can't hold. They are in \`tokens.css\` and \`components/bundle.css\` for both themes; change them in \`assets/tokens.css\`.`,
  '- Fonts: the latin subset of each variable font. The extension bundles every subset.',
  `- Components: ${[...excluded].join(' and ')}, the layout helpers, have no card of their own; the other components use them.`,
  '',
];
write(
  'README.md',
  readFileSync(join(root, 'scripts/design-system/brand-book.md'), 'utf8') +
    [...consuming, ...notSynced].join('\n'),
);
copy('scripts/design-system/cover.html', 'components/Cover/preview.html');

// What the index (project/design-system.json) needs from the build. Claude
// merges it into the live index, which the page also writes.
const reactVersion = (
  JSON.parse(readFileSync(join(root, 'node_modules/react/package.json'), 'utf8')) as {
    version: string;
  }
).version;
writeFileSync(
  join(outDir, 'index.json'),
  `${JSON.stringify(
    {
      namespace: 'Garden',
      libraries: [
        { name: 'react', version: reactVersion, global: 'React', file: 'components/lib/react.js' },
        {
          name: 'react-dom',
          version: reactVersion,
          global: 'ReactDOM',
          file: 'components/lib/react-dom.js',
        },
      ],
    },
    null,
    2,
  )}\n`,
);

// Hash every file, and compare with the last sync.
function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? listFiles(path) : [relative(projectDir, path)];
  });
}
const hashes = Object.fromEntries(
  listFiles(projectDir)
    .sort()
    .map((path) => [
      path,
      createHash('sha256')
        .update(readFileSync(join(projectDir, path)))
        .digest('hex'),
    ]),
);
write(syncFile, `${JSON.stringify({ ref, files: hashes }, null, 2)}\n`);

const previous: Record<string, string> = options.since
  ? (JSON.parse(readFileSync(resolve(options.since), 'utf8')) as { files: Record<string, string> })
      .files
  : {};
const changed = Object.keys(hashes).filter((path) => previous[path] !== hashes[path]);
const removed = Object.keys(previous).filter((path) => !(path in hashes));
writeFileSync(
  join(outDir, 'changes.json'),
  `${JSON.stringify({ ref, changed, removed }, null, 2)}\n`,
);

console.log(
  `Built ${String(Object.keys(hashes).length)} files from ${ref} in .design-system/project/`,
);
console.log(
  options.since
    ? `Since ${options.since}: ${String(changed.length)} changed, ${String(removed.length)} removed.`
    : 'No --since given: every file counts as changed.',
);
for (const path of changed) console.log(`  changed  ${path}`);
for (const path of removed) console.log(`  removed  ${path}`);
