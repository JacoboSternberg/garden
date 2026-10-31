import { createElement } from 'react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { splitSpacingProps } from '@/components/base/Box';
import type { MarginProps } from '@/components/base/Box';
import './Button.css';

/** Button styles from the design's Buttons board; see Button.css for each one's use. */
export const buttonVariants = ['primary', 'secondary', 'quiet', 'caution', 'link'] as const;

export type ButtonVariant = (typeof buttonVariants)[number];

/** `large` is for the blocked screen and onboarding only; `compact` for dense settings tables. */
export const buttonSizes = ['large', 'default', 'compact'] as const;

export type ButtonSize = (typeof buttonSizes)[number];

/** Elements Button can render as: a `button` for actions, an `a` for links out. */
export type ButtonElement = 'button' | 'a';

export type ButtonProps<E extends ButtonElement = 'button'> = MarginProps & {
  /** The button's style, e.g. `primary` for the view's main action. */
  variant: ButtonVariant;
  /** Height and padding. Defaults to `default`. */
  size?: ButtonSize;
  /** A stroke icon that leads the label. Without a label the button is square and needs an `aria-label`. */
  icon?: ReactNode;
  /**
   * `a` renders a link styled as this variant, e.g. a `link` out to an event
   * from the blocked screen. It takes `href` and the other anchor props;
   * links can't be disabled.
   */
  as?: E;
} & Omit<ComponentPropsWithoutRef<E>, 'as'>;

/**
 * A button in one of Garden's variants. Padding is set by the size, so only
 * the margin props from Box are taken. As a `button`, `type` defaults to
 * `button`; pass `type="submit"` for a form's action.
 */
export function Button<E extends ButtonElement = 'button'>({
  variant,
  size = 'default',
  icon,
  as,
  children,
  className,
  style,
  ...props
}: ButtonProps<E>) {
  const [margin, rest] = splitSpacingProps(props);
  const element = as ?? 'button';
  // Typed as any node: the generic props narrow `children` too far to check.
  const label: ReactNode = children;
  const hasLabel = label !== undefined && label !== null && label !== false;
  const classes = [
    'button',
    `button--${variant}`,
    `button--${size}`,
    icon !== undefined && (hasLabel ? 'button--with-icon' : 'button--icon-only'),
    className,
  ]
    .filter(Boolean)
    .join(' ');

  // createElement rather than JSX: props are checked against `E` at the call
  // site, but JSX can't relate them to a union of tags inside.
  return createElement(
    element,
    {
      // A button only submits a form when asked to; a link has no type.
      ...(element === 'button' && { type: 'button' }),
      ...rest,
      className: classes,
      style: { ...margin, ...style },
    },
    icon !== undefined && (
      <span className="button__icon" aria-hidden="true">
        {icon}
      </span>
    ),
    label,
  );
}
