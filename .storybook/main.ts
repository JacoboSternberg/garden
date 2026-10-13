import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig } from 'vite';

// The repo root, for the `@/` import alias that WXT sets up for the extension.
// Built from import.meta.url so this file doesn't need Node's types.
const root = decodeURIComponent(new URL('..', import.meta.url).pathname);

const config: StorybookConfig = {
  // Stories sit next to their component: components/Foo/Foo.tsx + components/Foo/Foo.stories.tsx.
  // Design tokens get reference stories next to their stylesheet in assets/.
  stories: ['../components/**/*.stories.tsx', '../assets/**/*.stories.tsx'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-vitest'],
  framework: '@storybook/react-vite',
  // Don't send usage data to Storybook; Garden's tooling sends nothing anywhere either.
  core: { disableTelemetry: true },
  viteFinal: (viteConfig) => mergeConfig(viteConfig, { resolve: { alias: { '@': root } } }),
};

export default config;
