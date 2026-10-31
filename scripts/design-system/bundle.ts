// Builds the Design System's scripts with Vite: Garden's components (and their
// stories, for the previews) as one classic script on window.Garden, and the
// React 19 the extension uses, which the page loads before it.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'vite';

const globals: Record<string, string> = {
  react: 'React',
  'react-dom': 'ReactDOM',
  'react-dom/client': 'ReactDOM',
};

type Output = { js: string; css: string };

/**
 * One IIFE that assigns `var <name>`, reading React from the page's globals:
 * `external` imports become those globals, and `aliases` swap in other modules.
 */
async function bundle(
  root: string,
  entry: string,
  name: string,
  external: string[],
  aliases: { find: RegExp; replacement: string }[] = [],
): Promise<Output> {
  const runtime = join(root, 'scripts/design-system/runtime');
  const result = await build({
    configFile: false,
    logLevel: 'warn',
    mode: 'production',
    root,
    define: { 'process.env.NODE_ENV': '"production"' },
    resolve: {
      alias: [
        { find: /^@\//, replacement: `${root}/` },
        { find: /^storybook\/test$/, replacement: join(runtime, 'storybook-test.ts') },
        { find: /^react\/jsx-runtime$/, replacement: join(runtime, 'jsx-runtime.ts') },
        ...aliases,
      ],
    },
    build: {
      write: false,
      emptyOutDir: false,
      cssCodeSplit: false,
      minify: true,
      lib: { entry, name, formats: ['iife'], fileName: () => `${name}.js` },
      rolldownOptions: {
        external,
        output: { globals },
      },
    },
  });

  let js = '';
  let css = '';
  for (const output of Array.isArray(result) ? result : [result]) {
    if (!('output' in output)) continue;
    for (const file of output.output) {
      if (file.type === 'chunk') js += file.code;
      else if (file.fileName.endsWith('.css')) css += String(file.source);
    }
  }
  // Consumers inline these scripts, where either sequence would end or escape the tag.
  if (/<\/script|<!--/i.test(js)) throw new Error(`${name}: the bundle contains </script or <!--`);
  return { js, css };
}

export type Bundles = {
  bundle: Output;
  react: string;
  reactDom: string;
};

export async function buildBundles(
  root: string,
  buildDir: string,
  stories: Record<string, string[]>,
  folders: Record<string, string>,
): Promise<Bundles> {
  const components = Object.keys(stories);
  mkdirSync(buildDir, { recursive: true });
  const entry = (file: string, code: string) => {
    const path = join(buildDir, file);
    writeFileSync(path, code);
    return path;
  };

  const garden = entry(
    'garden.tsx',
    [
      `import { createPreview } from '@/scripts/design-system/runtime/preview';`,
      ...components.flatMap((name) => [
        `import { ${name} } from '@/${folders[name] ?? ''}';`,
        `import * as ${name}Stories from '@/${folders[name] ?? ''}/${name}.stories';`,
      ]),
      `export { ${components.join(', ')} };`,
      `export const mountPreview = createPreview({`,
      ...components.map(
        (name) =>
          `  ${name}: { component: ${name}, stories: ${name}Stories, order: ${JSON.stringify(stories[name])} },`,
      ),
      `});`,
    ].join('\n'),
  );
  const react = entry('react.js', `import React from 'react';\nexport default React;\n`);
  const reactDom = entry(
    'react-dom.js',
    [
      `import ReactDOM from 'react-dom';`,
      `import { createRoot, hydrateRoot } from 'react-dom/client';`,
      `export default { ...ReactDOM, createRoot, hydrateRoot };`,
    ].join('\n'),
  );

  // React DOM is CommonJS and calls require('react'), which `external` leaves
  // as a bare require in an IIFE, so point it at the page's React instead.
  const reactGlobal = entry('react-global.cjs', 'module.exports = window.React;\n');

  return {
    bundle: await bundle(root, garden, 'Garden', Object.keys(globals)),
    react: (await bundle(root, react, 'React', [])).js,
    reactDom: (
      await bundle(root, reactDom, 'ReactDOM', [], [{ find: /^react$/, replacement: reactGlobal }])
    ).js,
  };
}
