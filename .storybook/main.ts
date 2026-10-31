import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig } from 'vite';

// The repo root, for the `@/` import alias that WXT sets up for the extension.
// Built from import.meta.url so this file doesn't need Node's types.
const root = decodeURIComponent(new URL('..', import.meta.url).pathname);

// The building blocks the other components are made from: their folders in
// components/base/ are listed in Storybook under Primitives/, the rest of base/ under
// Base/ and everything in components/app/ under App/. The Design System build
// (scripts/design-system/) groups its cards the same way.
export const primitives = ['Box', 'Icon', 'Stack', 'Text'];

// Every folder except the primitives. A plain !(Box|…|Text) would also drop
// folders that only start with one, such as TextArea (picomatch's negation
// matches prefixes), so those are added back with Text?*.
const notPrimitives = `@(!(${primitives.join('|')})|${primitives.map((name) => `${name}?*`).join('|')})`;

const config: StorybookConfig = {
  // Stories sit next to their component: components/app/Foo/Foo.tsx + Foo.stories.tsx in the
  // same folder, titled from that path under their group (App/Foo, Base/Foo or Primitives/Foo),
  // so they need no `title`. Design tokens get reference stories next to their stylesheet in
  // assets/, titled Foundations/…. The sidebar follows this order.
  stories: [
    '../assets/**/*.stories.tsx',
    {
      directory: '../components/base',
      files: `@(${primitives.join('|')})/*.stories.tsx`,
      titlePrefix: 'Primitives',
    },
    {
      directory: '../components/base',
      files: `${notPrimitives}/*.stories.tsx`,
      titlePrefix: 'Base',
    },
    {
      directory: '../components/app',
      files: '*/*.stories.tsx',
      titlePrefix: 'App',
    },
  ],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-vitest'],
  framework: '@storybook/react-vite',
  // Props tables from the TypeScript checker rather than the default react-docgen, which reads
  // each file alone: it showed imported types (BlockedSite[]) and the option types derived
  // from const lists ((typeof buttonVariants)[number]) as `unknown`.
  typescript: { reactDocgen: 'react-docgen-typescript' },
  // Don't send usage data to Storybook; Garden's tooling sends nothing anywhere either.
  core: { disableTelemetry: true },
  viteFinal: (viteConfig) => mergeConfig(viteConfig, { resolve: { alias: { '@': root } } }),
};

export default config;
