import { useId } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { Stack } from '@/components/Stack';
import { Text } from '@/components/Text';
import './Switch.css';

export type SwitchProps = {
  /** The setting's name. Always visible: it names the switch for screen readers too. */
  label: string;
  /** A line under the label saying what the setting does. */
  description?: string;
  checked: boolean;
  /** Called with the new value the moment the switch is flipped; there is no Save. */
  onCheckedChange: (checked: boolean) => void;
} & Omit<ComponentPropsWithoutRef<'button'>, 'role' | 'aria-checked' | 'onChange' | 'children'>;

/**
 * A setting row: the label (and optional description) on the left, the switch
 * on the right. A real `button` with `role="switch"`, so Space and Enter flip
 * it, and clicking the label does too. Use it for settings that apply at once,
 * never for one-off actions (a Button) or more than two options.
 */
export function Switch({
  label,
  description,
  checked,
  onCheckedChange,
  className,
  id,
  disabled,
  onClick,
  ...props
}: SwitchProps) {
  const generatedId = useId();
  const switchId = id ?? generatedId;
  const descriptionId = `${switchId}-description`;
  const classes = ['switch', disabled && 'switch--disabled', className].filter(Boolean).join(' ');

  return (
    <Stack direction="horizontal" align="center" justify="space-between" gap="$4" p-y="$3" className={classes}>
      <Stack gap="$0_5" style={{ minWidth: 0 }}>
        <Text variant="body" as="label" htmlFor={switchId} className="switch__label">
          {label}
        </Text>
        {description !== undefined && (
          <Text variant="label" id={descriptionId} className="switch__description">
            {description}
          </Text>
        )}
      </Stack>
      <button
        type="button"
        {...props}
        id={switchId}
        role="switch"
        aria-checked={checked}
        aria-describedby={description === undefined ? undefined : descriptionId}
        disabled={disabled}
        className="switch__control"
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) onCheckedChange(!checked);
        }}
      >
        <span className="switch__track">
          <span className="switch__knob" />
        </span>
      </button>
    </Stack>
  );
}
