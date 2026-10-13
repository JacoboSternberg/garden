import { createElement } from 'react';
import type { ComponentPropsWithoutRef, CSSProperties } from 'react';
import { spacingPropNames, spacingStyle } from './spacing';
import type { SpacingProps } from './spacing';

export const boxDisplays = ['flex', 'inline-flex', 'block', 'inline-block', 'grid'] as const;

export type BoxDisplay = (typeof boxDisplays)[number];

/** Elements Box can render as. */
export type BoxElement =
  | 'div'
  | 'span'
  | 'section'
  | 'article'
  | 'aside'
  | 'header'
  | 'footer'
  | 'main'
  | 'nav'
  | 'form'
  | 'fieldset'
  | 'ul'
  | 'ol'
  | 'li';

export type BoxProps<E extends BoxElement = 'div'> = SpacingProps & {
  /** Defaults to `flex`; Box is mostly for laying out its children. */
  display?: BoxDisplay;
  /** `align-items`, for flex and grid. */
  align?: CSSProperties['alignItems'];
  /** `justify-content`, for flex and grid. */
  justify?: CSSProperties['justifyContent'];
  /** The element to render, so the layout keeps the page's structure: e.g. a `ul` or `section`. */
  as?: E;
} & Omit<ComponentPropsWithoutRef<E>, 'as'>;

/** A general container with spacing from Garden's scale. */
export function Box<E extends BoxElement = 'div'>({
  display = 'flex',
  align,
  justify,
  as,
  style,
  ...props
}: BoxProps<E>) {
  // The spacing props become styles; everything else goes to the element.
  const spacingNames: ReadonlySet<string> = new Set(spacingPropNames);
  const rest = Object.fromEntries(Object.entries(props).filter(([name]) => !spacingNames.has(name)));
  // createElement rather than JSX: props are checked against `E` at the call
  // site, but JSX can't relate them to a union of tags inside.
  return createElement(as ?? 'div', {
    ...rest,
    style: {
      display,
      alignItems: align,
      justifyContent: justify,
      ...spacingStyle(props),
      ...style,
    },
  });
}
