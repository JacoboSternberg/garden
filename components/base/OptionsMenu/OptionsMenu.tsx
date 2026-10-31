import { useEffect, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { Icon } from '@/components/base/Icon';
import type { IconName } from '@/components/base/Icon';
import { Text } from '@/components/base/Text';
import './OptionsMenu.css';

/** Option styles: `caution` for options that take something away, e.g. removing a site. */
export const optionVariants = ['default', 'caution'] as const;

export type OptionVariant = (typeof optionVariants)[number];

export interface MenuOption {
  /** What the option does, e.g. "Set schedule". Unique within the menu. */
  label: string;
  /** A leading icon, from the ones Icon bundles. */
  icon?: IconName;
  /** The option's style. Defaults to `default`. */
  variant?: OptionVariant;
  /** Keeps the option in the menu, muted and reachable, but choosing it does nothing. */
  disabled?: boolean;
  /** Called when the option is chosen, by click, Enter or Space. */
  onSelect: () => void;
}

/** An option, or `'divider'` for a line between groups of options. */
export type MenuItem = MenuOption | 'divider';

export interface OptionsMenuProps {
  /** Names the menu for screen readers, e.g. "Options for news.site". */
  label: string;
  /** The options, top to bottom. */
  options: readonly MenuItem[];
  /** Called when the menu should close: Escape, or Tab out of it. */
  onClose: () => void;
  /** Focuses the first option on mount, e.g. when the menu was opened from the keyboard. */
  autoFocus?: boolean;
}

function Option({ label, icon, variant = 'default', disabled = false, onSelect }: MenuOption) {
  const classes = ['options-menu__item', `options-menu__item--${variant}`].join(' ');
  return (
    // aria-disabled rather than disabled, so the option stays focusable and
    // the arrow keys still reach it.
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      aria-disabled={disabled}
      className={classes}
      onClick={() => {
        if (!disabled) onSelect();
      }}
    >
      {icon !== undefined && <Icon name={icon} />}
      <Text variant="body" as="span" className="options-menu__label">
        {label}
      </Text>
    </button>
  );
}

/**
 * A small menu of options, opened from an icon button beside what they act
 * on. It is a WAI-ARIA menu: the arrow keys, Home and End move between
 * options, and Escape or Tab close it. Choosing an option doesn't close it;
 * the holder does that in the option's `onSelect`.
 */
export function OptionsMenu({ label, options, onClose, autoFocus = false }: OptionsMenuProps) {
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoFocus) menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [autoFocus]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')];
    // biome-ignore lint/complexity/useIndexOf: activeElement is an Element or null, which indexOf on HTMLElement[] rejects.
    const current = items.findIndex((item) => item === document.activeElement);
    const focus = (index: number) => {
      event.preventDefault();
      items.at(index % items.length)?.focus();
    };
    switch (event.key) {
      case 'ArrowDown':
        focus(current + 1);
        break;
      case 'ArrowUp':
        // -1 from the first option wraps to the last.
        focus(current - 1);
        break;
      case 'Home':
        focus(0);
        break;
      case 'End':
        focus(-1);
        break;
      case 'Escape':
        event.preventDefault();
        onClose();
        break;
      case 'Tab':
        // Focus moves on as usual; the menu just goes with it.
        onClose();
        break;
    }
  }

  return (
    <div
      ref={menu}
      role="menu"
      aria-label={label}
      className="options-menu"
      onKeyDown={handleKeyDown}
    >
      {options.map((item, index) =>
        item === 'divider' ? (
          // Dividers have no identity of their own; their place in the list is it.
          <hr key={`divider-${String(index)}`} className="options-menu__divider" />
        ) : (
          <Option key={item.label} {...item} />
        ),
      )}
    </div>
  );
}
