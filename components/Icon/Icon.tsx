import type { ComponentPropsWithoutRef } from 'react';
import type { TablerIcon } from '@tabler/icons-react';
import {
  IconAlertTriangle,
  IconCheck,
  IconChevronDown,
  IconClock,
  IconClockOff,
  IconDots,
  IconInfoCircle,
  IconLeaf,
  IconPlus,
  IconSettings,
  IconX,
} from '@tabler/icons-react';
import './Icon.css';

/**
 * Garden's icons, drawn by Tabler (https://tabler.io/icons) and keyed by
 * Tabler's own names, so `name` matches the icon's page on tabler.io.
 *
 * Only the icons listed here are bundled: importing Tabler's whole set to
 * look names up at runtime would ship thousands of icons with the extension.
 * To use a new icon, find it on tabler.io, import its `Icon…` component and
 * add it here under its name.
 */
const icons = {
  'alert-triangle': IconAlertTriangle,
  check: IconCheck,
  'chevron-down': IconChevronDown,
  clock: IconClock,
  'clock-off': IconClockOff,
  dots: IconDots,
  'info-circle': IconInfoCircle,
  leaf: IconLeaf,
  plus: IconPlus,
  settings: IconSettings,
  x: IconX,
} satisfies Record<string, TablerIcon>;

export type IconName = keyof typeof icons;

export const iconNames = Object.keys(icons) as IconName[];

export function isIconName(name: string): name is IconName {
  return Object.hasOwn(icons, name);
}

/**
 * The design draws strokes at 1.6, and the small marks (the check, the chevron,
 * the × and the plus) a touch bolder so they hold up beside it. Tabler's own is 2.
 */
const boldIcons: ReadonlySet<IconName> = new Set(['check', 'chevron-down', 'plus', 'x']);

export type IconProps = {
  /** A Tabler icon name, as on tabler.io, from the ones Garden bundles. */
  name: IconName;
} & Omit<ComponentPropsWithoutRef<'svg'>, 'children' | 'stroke'>;

/**
 * A stroke icon on Tabler's 24px grid, in the text color. It is decorative,
 * hidden from screen readers: the button or banner holding it carries the
 * words. It renders 18px; a holder can size it in its own CSS, e.g. 20px in
 * a block banner or on an icon-only button.
 */
export function Icon({ name, className, ...props }: IconProps) {
  const TablerIconComponent = icons[name];
  return (
    <TablerIconComponent
      aria-hidden="true"
      focusable="false"
      {...props}
      stroke={boldIcons.has(name) ? 1.8 : 1.6}
      className={['icon', className].filter(Boolean).join(' ')}
    />
  );
}
