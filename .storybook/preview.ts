import type { Preview } from '@storybook/react-vite';
// The same global styles the extension pages load, so components look as they
// do in the popup.
import '@/assets/fonts.css';
import '@/entrypoints/popup/style.css';

const preview: Preview = {
  // A docs page per component, built from its props and stories.
  tags: ['autodocs'],
};

export default preview;
