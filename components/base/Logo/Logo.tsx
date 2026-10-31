import type { ComponentPropsWithoutRef } from 'react';
import slateNight from '@/assets/logo/garden-logo-dark.svg';
import sage from '@/assets/logo/garden-logo-light.svg';
import './Logo.css';

/**
 * Sizes in px. The logo's painted brushwork turns to mush below 32px, so
 * smaller sizes aren't offered. 56 leads the resting card, 40 stands in for
 * a banner's icon.
 */
export const logoSizes = [32, 40, 48, 56, 64] as const;

export type LogoSize = (typeof logoSizes)[number];

type LogoProps = {
  /** Width and height in px, from the offered sizes; never below 32. */
  size: LogoSize;
  /**
   * What the logo is called for screen readers. It is decorative by default,
   * hidden from them: set it only where the logo stands alone.
   */
  label?: string;
} & Omit<ComponentPropsWithoutRef<'span'>, 'children'>;

/**
 * Garden's painted logo: sage in light mode, slate night in dark, never
 * mixed. Both are drawn and the `--logo-*-display` tokens show the one that
 * suits the mode, so it follows the browser, and Storybook's Theme toolbar,
 * without any script.
 */
export function Logo({ size, label, className, style, ...props }: LogoProps) {
  const classes = ['logo', className].filter(Boolean).join(' ');
  const labelled =
    label === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label };

  return (
    <span
      {...props}
      {...labelled}
      className={classes}
      style={{ width: size, height: size, ...style }}
    >
      <img className="logo__image logo__image--sage" src={sage} alt="" />
      <img className="logo__image logo__image--slate" src={slateNight} alt="" />
    </span>
  );
}
