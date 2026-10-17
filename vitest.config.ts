import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// Runs every story as a test in headless Chromium: it must render, its play
// function must pass, and it must have no accessibility violations.
// See https://storybook.js.org/docs/writing-tests/integrations/vitest-addon
// Stories tagged `motion` run a second time with reduced motion, so their play
// functions can check the still fallback.
export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        // Reads .storybook/main.ts, so stories, the `@/` alias and global styles match Storybook.
        plugins: [storybookTest({ configDir: '.storybook' })],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
      {
        extends: true,
        plugins: [storybookTest({ configDir: '.storybook', tags: { include: ['motion'] } })],
        test: {
          name: 'storybook-reduced-motion',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({ contextOptions: { reducedMotion: 'reduce' } }),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
