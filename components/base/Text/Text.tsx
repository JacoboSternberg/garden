import { createElement } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import './Text.css';

/** The type scale's styles; see Text.css for each one's size and use. */
export const textVariants = [
  'display',
  'title-1',
  'title-2',
  'title-3',
  'body-lg',
  'body',
  'body-sm',
  'label',
  'caption',
  'overline',
  'code',
  'numeric',
] as const;

export type TextVariant = (typeof textVariants)[number];

/** Elements Text can render as. */
export type TextElement =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'p'
  | 'span'
  | 'div'
  | 'label'
  | 'legend'
  | 'strong'
  | 'em'
  | 'code'
  | 'kbd'
  | 'time';

/** The element each variant renders when `as` isn't given. */
const defaultElements = {
  display: 'h1',
  'title-1': 'h1',
  'title-2': 'h2',
  'title-3': 'h3',
  'body-lg': 'p',
  body: 'p',
  'body-sm': 'p',
  label: 'span',
  caption: 'span',
  overline: 'span',
  code: 'code',
  numeric: 'span',
} as const satisfies Record<TextVariant, TextElement>;

export type TextProps<E extends TextElement = 'span'> = {
  /** The type style, from Garden's type scale. */
  variant: TextVariant;
  /**
   * The element to render, when the variant's default doesn't fit the page's
   * structure: e.g. a `title-3` that is the page's only heading should be an
   * `h1`, and a field's `label` should be a `label` with `htmlFor`.
   */
  as?: E;
} & Omit<ComponentPropsWithoutRef<E>, 'as'>;

/** Text in one of Garden's type styles. Style is the variant; structure is `as`. */
export function Text<E extends TextElement = 'span'>({
  variant,
  as,
  className,
  ...props
}: TextProps<E>) {
  const classes = ['text', `text--${variant}`, className].filter(Boolean).join(' ');
  // createElement rather than JSX: props are checked against `E` at the call
  // site, but JSX can't relate them to a union of tags inside.
  return createElement(as ?? defaultElements[variant], { ...props, className: classes });
}
