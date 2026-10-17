import type { ComponentPropsWithoutRef } from 'react';
import './Switch.css';

/** A switch has no visible text of its own, so it is named by one of these. */
export type SwitchName =
  | {
      /** The switch's name, when no visible label names it. */
      'aria-label': string;
      'aria-labelledby'?: never;
    }
  | {
      /** The id of the visible label that names the switch. */
      'aria-labelledby': string;
      'aria-label'?: never;
    };

export type SwitchProps = SwitchName & {
  /** Whether the switch is on. */
  checked: boolean;
  /** Called with the new value the moment the switch is flipped; there is no Save. */
  onCheckedChange: (checked: boolean) => void;
} & Omit<
    ComponentPropsWithoutRef<'button'>,
    'role' | 'aria-checked' | 'aria-label' | 'aria-labelledby' | 'onChange' | 'children'
  >;

/**
 * A switch for a setting that applies the moment it is flipped. A real
 * `button` with `role="switch"`, so Space and Enter flip it. Never use one for
 * a one-off action (a Button) or a choice of more than two options. Beside a
 * visible label, use SwitchRow, which names it and lets the label flip it.
 */
export function Switch({ checked, onCheckedChange, className, onClick, ...props }: SwitchProps) {
  return (
    <button
      type="button"
      {...props}
      role="switch"
      aria-checked={checked}
      className={['switch', className].filter(Boolean).join(' ')}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) onCheckedChange(!checked);
      }}
    >
      <span className="switch__track">
        <span className="switch__knob" />
      </span>
    </button>
  );
}
