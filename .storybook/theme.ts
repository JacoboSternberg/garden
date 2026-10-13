import type { Decorator, Preview } from '@storybook/react-vite';
import tokensCss from '@/assets/tokens.css?raw';

// Garden follows the browser's color scheme: tokens.css swaps in its dark
// values under `prefers-color-scheme: dark`, and the extension has no theme
// setting of its own. A page can't change that media query for itself, so to
// preview either mode Storybook copies the chosen block of tokens.css onto
// :root, which then wins over the media query. The values still come only from
// tokens.css.

export type Theme = 'system' | 'light' | 'dark';

const darkQuery = '@media (prefers-color-scheme: dark)';

/** The declarations inside the first `:root { … }` rule of `css`. */
function rootDeclarations(css: string): string {
  const start = css.indexOf(':root {');
  const end = css.indexOf('}', start);
  if (start === -1 || end === -1) {
    throw new Error('Garden Storybook: tokens.css has no :root block to preview');
  }
  return css.slice(start + ':root {'.length, end);
}

const [lightCss = '', darkCss = ''] = tokensCss.split(darkQuery);
const declarations = {
  light: rootDeclarations(lightCss),
  dark: rootDeclarations(darkCss),
};

const style = document.createElement('style');
style.dataset.gardenTheme = '';
document.head.append(style);

function applyTheme(theme: Theme) {
  // :root:root outranks tokens.css's own :root rules, wherever they load.
  style.textContent =
    theme === 'system' ? '' : `:root:root {${declarations[theme]} color-scheme: ${theme}; }`;
}

function isTheme(value: unknown): value is Theme {
  return value === 'system' || value === 'light' || value === 'dark';
}

/** Applies the toolbar's (or a story's) `theme` global before the story renders. */
export const withTheme: Decorator = (Story, { globals }) => {
  applyTheme(isTheme(globals.theme) ? globals.theme : 'system');
  return Story();
};

export const themeGlobalType = {
  description: 'Light or dark values for the color tokens',
  toolbar: {
    title: 'Theme',
    icon: 'mirror',
    items: [
      { value: 'system', title: 'Follow browser', icon: 'browser' },
      { value: 'light', title: 'Light', icon: 'sun' },
      { value: 'dark', title: 'Dark', icon: 'moon' },
    ],
    dynamicTitle: true,
  },
} satisfies NonNullable<Preview['globalTypes']>[string];
