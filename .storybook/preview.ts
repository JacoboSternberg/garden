import type { Preview } from '@storybook/react-vite';
// The same global styles the extension pages load, so components look as they
// do in the popup.
import '@/assets/tokens.css';
import '@/assets/fonts.css';
import '@/entrypoints/popup/style.css';

const preview: Preview = {
  // A docs page per component, built from its props and stories.
  tags: ['autodocs'],
  parameters: {
    // Accessibility violations fail the story's test (pnpm test:stories), not just warn.
    a11y: { test: 'error' },
  },
};

export default preview;
