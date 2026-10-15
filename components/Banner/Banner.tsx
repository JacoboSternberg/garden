import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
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
   * A stroke icon in place of the tone's own, e.g. a clock for a schedule.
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
  tone: BannerTone;
  layout?: 'inline';
  /** One text action pushed to the end, e.g. an Undo: a compact `link` Button. */
  action?: ReactNode;
  title?: never;
  actions?: never;
  onDismiss?: never;
};

type BlockBannerProps = {
  layout: 'block';
  /** A short title in the tone's color, above the message. */
  title: string;
  /** Compact Buttons below the message. */
  actions?: ReactNode;
  action?: never;
} & (
  | {
      tone: 'info' | 'calm';
      /** Adds a quiet × that calls this. Leave it out to keep the banner until it no longer applies. */
      onDismiss?: () => void;
    }
  | {
      tone: 'caution';
      /** A caution never dismisses; it is answered by its actions. */
      onDismiss?: never;
    }
);

export type BannerProps = BannerBase & (InlineBannerProps | BlockBannerProps);

// TODO(GAR-47): Draw these and the dismiss × with Garden's shared icon
// approach once there is one, instead of inline SVG here.
/** The tones' own icons, from the design: i, a triangle, a check. */
const toneIcons: Record<BannerTone, ReactNode> = {
  info: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.5" />
    </svg>
  ),
  caution: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 4 3 20h18z" />
      <path d="M12 10v4M12 17v.5" />
    </svg>
  ),
  calm: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12.5 10 17l9-10" />
    </svg>
  ),
};

const dismissIcon = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
  >
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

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
        {icon ?? toneIcons[tone]}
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
              icon={dismissIcon}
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
