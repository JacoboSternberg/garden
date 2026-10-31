import type { ComponentPropsWithoutRef } from 'react';
import { Field } from '@/components/base/Field';
import type { FieldProps } from '@/components/base/Field';

/** Single-line types LineInput takes. Checkboxes, dates and the like will get their own components. */
export const lineInputTypes = [
  'text',
  'url',
  'email',
  'search',
  'password',
  'tel',
  'number',
] as const;

export type LineInputType = (typeof lineInputTypes)[number];

export type LineInputProps = Omit<FieldProps, 'children'> & {
  /** Defaults to `text`. */
  type?: LineInputType;
} & Omit<
    ComponentPropsWithoutRef<'input'>,
    'type' | 'children' | 'id' | 'disabled' | 'className' | 'aria-describedby' | 'aria-invalid'
  >;

/**
 * A single-line text field with its label above and an optional helper or
 * caution line below. `label`, `hint`, `caution`, `disabled`, `id` and
 * `className` go to the Field around it (`className` on its wrapper); every
 * other prop goes to the `input`.
 */
export function LineInput({
  label,
  hint,
  caution,
  disabled,
  id,
  'aria-describedby': describedBy,
  className,
  type = 'text',
  ...props
}: LineInputProps) {
  return (
    <Field
      label={label}
      hint={hint}
      caution={caution}
      disabled={disabled}
      id={id}
      aria-describedby={describedBy}
      className={className}
    >
      {(control) => <input type={type} {...props} {...control} />}
    </Field>
  );
}
