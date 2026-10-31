import { useId } from 'react';
import type { ReactNode } from 'react';
import { Stack } from '@/components/base/Stack';
import { Switch } from '@/components/base/Switch';
import type { SwitchProps } from '@/components/base/Switch';
import { Text } from '@/components/base/Text';
import './SwitchRow.css';

export type SwitchRowProps = Omit<SwitchProps, 'aria-label' | 'aria-labelledby'> & {
  /** The setting's name. Always visible: it names the switch for screen readers too. */
  label: string;
  /** A line under the label saying what the setting does. */
  description?: ReactNode;
};

/**
 * A setting row: the label (and optional description) on the left, a Switch
 * on the right. Clicking the label flips the switch too. `className` goes on
 * the row; every other prop goes to the Switch.
 */
export function SwitchRow({
  label,
  description,
  className,
  id,
  disabled,
  ...props
}: SwitchRowProps) {
  const generatedId = useId();
  const switchId = id ?? generatedId;
  const labelId = `${switchId}-label`;
  const descriptionId = `${switchId}-description`;
  const classes = ['switch-row', disabled && 'switch-row--disabled', className]
    .filter(Boolean)
    .join(' ');

  return (
    <Stack
      direction="horizontal"
      align="center"
      justify="space-between"
      gap="$4"
      p-y="$3"
      className={classes}
    >
      <Stack gap="$0_5" style={{ minWidth: 0 }}>
        <Text
          variant="body"
          as="label"
          id={labelId}
          htmlFor={switchId}
          className="switch-row__label"
        >
          {label}
        </Text>
        {description !== undefined && (
          <Text variant="label" id={descriptionId} className="switch-row__description">
            {description}
          </Text>
        )}
      </Stack>
      <Switch
        {...props}
        id={switchId}
        aria-labelledby={labelId}
        aria-describedby={description === undefined ? undefined : descriptionId}
        disabled={disabled}
      />
    </Stack>
  );
}
