import { createElement } from 'react';
import type { Decorator, Preview } from '@storybook/react-vite';
import tokensCss from '@/assets/tokens.css?raw';

// Garden follows the browser's color scheme: tokens.css swaps in its dark
// values under `prefers-color-scheme: dark`, and the extension has no theme
// setting of its own. A page can't change that media query for itself, so to
// preview either mode Storybook copies the chosen block of tokens.css onto
// :root, which then wins over the media query. The values still come only from
// tokens.css.
//
// A Docs page renders every story of a component in one document, so one
// story's :root would win for all of them. There each story is wrapped in an
// element that takes its own theme, and :root is left to the browser.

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

// For the Docs page: the same declarations, scoped to a story's wrapper.
const scopedStyle = document.createElement('style');
scopedStyle.dataset.gardenScopedTheme = '';
scopedStyle.textContent = (['light', 'dark'] as const)
  .map(
    (theme) => `[data-garden-theme='${theme}'] {${declarations[theme]} color-scheme: ${theme}; }`,
  )
  .join('\n');
document.head.append(scopedStyle);

function applyTheme(theme: Theme) {
  // :root:root outranks tokens.css's own :root rules, wherever they load.
  style.textContent =
    theme === 'system' ? '' : `:root:root {${declarations[theme]} color-scheme: ${theme}; }`;
}

function isTheme(value: unknown): value is Theme {
  return value === 'system' || value === 'light' || value === 'dark';
}

/** Applies the toolbar's (or a story's) `theme` global before the story renders. */
export const withTheme: Decorator = (Story, { globals, viewMode }) => {
  const theme = isTheme(globals.theme) ? globals.theme : 'system';
  if (viewMode === 'docs') {
    applyTheme('system');
    // `contents` keeps the wrapper out of the layout; custom properties still inherit through it.
    return createElement(
      'div',
      {
        'data-garden-theme': theme === 'system' ? undefined : theme,
        style: { display: 'contents' },
      },
      Story(),
    );
  }
  applyTheme(theme);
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
