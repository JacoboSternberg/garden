import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { Button } from '@/components/base/Button';
import { Icon } from '@/components/base/Icon';
import type { IconName } from '@/components/base/Icon';
import { Text } from '@/components/base/Text';
import './Banner.css';

/**
 * Garden has no red. `info` says what will happen, `caution` asks you to
 * think twice, `calm` confirms.
 */
export const bannerTones = ['info', 'caution', 'calm'] as const;

export type BannerTone = (typeof bannerTones)[number];

/** `inline` is one line with one optional action; `block` adds a title, actions and a dismiss. */
export const bannerLayouts = ['inline', 'block'] as const;

export type BannerLayout = (typeof bannerLayouts)[number];

type BannerBase = {
  /** The message. */
  children: ReactNode;
  /**
   * An icon in place of the tone's own, e.g. `<Icon name="clock" />` for a schedule.
   * It takes the tone's color and is hidden from screen readers.
   */
  icon?: ReactNode;
  /**
   * Defaults to `status`, and to `alert` for a caution block. Use `alert`
   * only for a caution that blocks what the user was doing.
   */
  role?: 'status' | 'alert';
} & Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'role' | 'title'>;

type InlineBannerProps = {
  /** The banner's tone: `info`, `caution` or `calm`. */
  tone: BannerTone;
  /** `inline` (the default) is one line; `block` adds a title, actions and a dismiss. */
  layout?: 'inline';
  /** One text action pushed to the end, e.g. an Undo: a compact `link` Button. */
  action?: ReactNode;
  title?: never;
  actions?: never;
  onDismiss?: never;
};

type BlockBannerProps = {
  /** `block` adds a title, actions and a dismiss; `inline` is one line. */
  layout: 'block';
  /** A short title in the tone's color, above the message. */
  title: string;
  /** Compact Buttons below the message. */
  actions?: ReactNode;
  action?: never;
} & (
  | {
      /** The banner's tone: `info`, `caution` or `calm`. */
      tone: 'info' | 'calm';
      /** Adds a quiet × that calls this. Leave it out to keep the banner until it no longer applies. */
      onDismiss?: () => void;
    }
  | {
      /** The banner's tone: `info`, `caution` or `calm`. */
      tone: 'caution';
      /** A caution never dismisses; it is answered by its actions. */
      onDismiss?: never;
    }
);

export type BannerProps = BannerBase & (InlineBannerProps | BlockBannerProps);

/** The tones' own icons: i, a triangle, a check. */
const toneIcons: Record<BannerTone, IconName> = {
  info: 'info-circle',
  caution: 'alert-triangle',
  calm: 'check',
};

/**
 * A message in one of Garden's three tones, the full width of its column and
 * above what it refers to. Show at most one block banner per view.
 */
export function Banner({
  tone,
  layout = 'inline',
  title,
  children,
  icon,
  action,
  actions,
  onDismiss,
  role,
  className,
  ...props
}: BannerProps) {
  const isBlock = layout === 'block';
  const classes = [
    'banner',
    `banner--${tone}`,
    `banner--${layout}`,
    onDismiss !== undefined && 'banner--dismissable',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      {...props}
      role={role ?? (isBlock && tone === 'caution' ? 'alert' : 'status')}
      className={classes}
    >
      <span className="banner__icon" aria-hidden="true">
        {icon ?? <Icon name={toneIcons[tone]} />}
      </span>
      {isBlock ? (
        <>
          <div className="banner__body">
            <Text variant="body" className="banner__title">
              {title}
            </Text>
            <Text variant="body-sm" as="div" className="banner__message">
              {children}
            </Text>
            {actions !== undefined && <div className="banner__actions">{actions}</div>}
          </div>
          {onDismiss !== undefined && (
            <Button
              variant="quiet"
              icon={<Icon name="x" />}
              aria-label="Dismiss"
              className="banner__dismiss"
              onClick={onDismiss}
            />
          )}
        </>
      ) : (
        <>
          <Text variant="body-sm" as="div" className="banner__message">
            {children}
          </Text>
          {action !== undefined && <div className="banner__action">{action}</div>}
        </>
      )}
    </div>
  );
}
