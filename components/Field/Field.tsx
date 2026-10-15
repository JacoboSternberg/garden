import { useId } from 'react';
import type { ReactNode } from 'react';
import { Stack } from '@/components/Stack';
import { Text } from '@/components/Text';
import './Field.css';

/** What Field hands its control: spread these onto the `input`, `select` or `textarea`. */
export interface FieldControlProps {
  id: string;
  className: 'field-control';
  disabled: boolean | undefined;
  'aria-describedby': string | undefined;
  'aria-invalid': true | undefined;
}

export interface FieldProps {
  /** The field's name, always visible above it. It names the control for screen readers too. */
  label: string;
  /** The helper line below the field, e.g. what the value is used for. */
  hint?: string;
  /**
   * A gentle correction that replaces the hint and edges the field in
   * --caution. Set it when the field loses focus, never while the user is
   * typing, and clear it once they edit the value.
   */
  caution?: string;
  /** Mutes the label and the control. Use the hint to say why it is off and how to turn it on. */
  disabled?: boolean;
  /** The control's id. Generated when left out. */
  id?: string;
  /** More ids describing the control, read after the hint or caution. */
  'aria-describedby'?: string;
  /** Goes on the field's wrapper. */
  className?: string;
  /** Renders the control from the props Field gives it. */
  children: (control: FieldControlProps) => ReactNode;
}

/**
 * A labelled form field: the label above, the control, and a helper or
 * caution line below. Field wires the label and that line to the control and
 * holds the well styles every control shares (`.field-control` in
 * Field.css), so LineInput, and later Select and TextArea, only render their
 * element. Prefer those components; use Field directly for a new kind of
 * control.
 */
export function Field({
  label,
  hint,
  caution,
  disabled,
  id,
  'aria-describedby': describedBy,
  className,
  children,
}: FieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const footerId = `${controlId}-footer`;
  const hasFooter = caution !== undefined || hint !== undefined;
  const describedByIds = [hasFooter && footerId, describedBy].filter(Boolean);
  const classes = ['field', disabled && 'field--disabled', className].filter(Boolean).join(' ');

  return (
    <Stack gap="$1_5" className={classes}>
      <Text variant="label" as="label" htmlFor={controlId} className="field__label">
        {label}
      </Text>
      {children({
        id: controlId,
        className: 'field-control',
        disabled,
        'aria-describedby': describedByIds.length > 0 ? describedByIds.join(' ') : undefined,
        'aria-invalid': caution === undefined ? undefined : true,
      })}
      {caution === undefined ? (
        hint !== undefined && (
          <Text variant="caption" id={footerId}>
            {hint}
          </Text>
        )
      ) : (
        <Text variant="caption" id={footerId} className="field__caution">
          <svg
            className="field__caution-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3.5 21.5 20h-19z" />
          </svg>
          {caution}
        </Text>
      )}
    </Stack>
  );
}
