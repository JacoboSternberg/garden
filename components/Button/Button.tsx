import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { splitSpacingProps } from '@/components/Box';
import type { MarginProps } from '@/components/Box';
import './Button.css';

/** Button styles from the design's Buttons board; see Button.css for each one's use. */
export const buttonVariants = ['primary', 'secondary', 'quiet', 'caution', 'link'] as const;

export type ButtonVariant = (typeof buttonVariants)[number];

/** `large` is for the blocked screen and onboarding only; `compact` for dense settings tables. */
export const buttonSizes = ['large', 'default', 'compact'] as const;

export type ButtonSize = (typeof buttonSizes)[number];

export type ButtonProps = MarginProps & {
  variant: ButtonVariant;
  size?: ButtonSize;
  /** A stroke icon that leads the label. Without a label the button is square and needs an `aria-label`. */
  icon?: ReactNode;
} & ComponentPropsWithoutRef<'button'>;

/**
 * A button in one of Garden's variants. Padding is set by the size, so only
 * the margin props from Box are taken. `type` defaults to `button`; pass
 * `type="submit"` for a form's action.
 */
export function Button({
  variant,
  size = 'default',
  icon,
  children,
  type = 'button',
  className,
  style,
  ...props
}: ButtonProps) {
  const [margin, rest] = splitSpacingProps(props);
  const hasLabel = children !== undefined && children !== null && children !== false;
  const classes = [
    'button',
    `button--${variant}`,
    `button--${size}`,
    icon !== undefined && (hasLabel ? 'button--with-icon' : 'button--icon-only'),
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button {...rest} type={type} className={classes} style={{ ...margin, ...style }}>
      {icon !== undefined && (
        <span className="button__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </button>
  );
}
