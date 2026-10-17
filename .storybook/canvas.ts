import { createElement } from 'react';
import type { CSSProperties } from 'react';
import type { Decorator } from '@storybook/react-vite';

/**
 * How a story sits on Garden's canvas, set with the `canvas` parameter:
 * `parameters: { canvas: { maxWidth: '24rem' } }`.
 */
export type CanvasParameters = {
  /** Caps the story's width, e.g. the popup's 23.75rem. Defaults to the full width. */
  maxWidth?: string;
  /** Space around the story. Defaults to `var(--space-6)`. */
  padding?: string;
  /** Centers the story in the canvas, for a single mark such as the logo. */
  centered?: boolean;
};

function canvasParameters(value: unknown): CanvasParameters {
  if (typeof value !== 'object' || value === null) return {};
  const { maxWidth, padding, centered } = value as Record<string, unknown>;
  return {
    maxWidth: typeof maxWidth === 'string' ? maxWidth : undefined,
    padding: typeof padding === 'string' ? padding : undefined,
    centered: centered === true,
  };
}

/**
 * Paints Garden's canvas behind every story, from the color tokens, so the
 * story sits on the same ground as in the popup in light and dark mode, on
 * its own page and on the Docs page alike. In story view it fills the frame;
 * on the Docs page each preview sizes to fit.
 */
export const withCanvas: Decorator = (Story, { parameters, viewMode }) => {
  const { maxWidth, padding = 'var(--space-6)', centered } = canvasParameters(parameters.canvas);
  const style: CSSProperties = {
    minHeight: viewMode === 'docs' ? undefined : '100vh',
    boxSizing: 'border-box',
    padding,
    background: 'var(--bg-canvas)',
    color: 'var(--text-primary)',
    ...(centered && { display: 'flex', alignItems: 'center', justifyContent: 'center' }),
  };
  return createElement(
    'div',
    { style },
    maxWidth === undefined ? Story() : createElement('div', { style: { maxWidth } }, Story()),
  );
};
