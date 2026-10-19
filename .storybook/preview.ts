import type { Preview } from '@storybook/react-vite';
// The same global styles the extension pages load, so components look as they
// do in the popup.
import '@/assets/tokens.css';
import '@/assets/fonts.css';
import '@/assets/spacing.css';
import '@/assets/radius.css';
import '@/entrypoints/popup/style.css';
import { withCanvas } from './canvas';
import { themeGlobalType, withTheme } from './theme';

const preview: Preview = {
  // A docs page per component, built from its props and stories.
  tags: ['autodocs'],
  // Theme toolbar: follow the browser, or preview the light or dark tokens.
  // Stories can pin one with `globals: { theme: 'dark' }`.
  globalTypes: { theme: themeGlobalType },
  initialGlobals: { theme: 'system' },
  // Later decorators wrap earlier ones: the theme wraps the canvas, so on the
  // Docs page the canvas reads its story's theme.
  decorators: [withCanvas, withTheme],
  parameters: {
    // The canvas decorator fills the frame and spaces the story; stories
    // adjust it with the `canvas` parameter (see canvas.ts) instead of their own wrapper.
    layout: 'fullscreen',
    // Accessibility violations fail the story's test (pnpm test:stories), not just warn.
    a11y: { test: 'error' },
    // Stories set their ground from the color tokens, so the Theme toolbar
    // replaces Storybook's background picker, which only painted behind them.
    backgrounds: { disable: true },
  },
};

export default preview;
