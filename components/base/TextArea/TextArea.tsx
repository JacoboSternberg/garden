import type { ComponentPropsWithoutRef } from 'react';
import { Field } from '@/components/base/Field';
import type { FieldProps } from '@/components/base/Field';
import './TextArea.css';

export type TextAreaProps = Omit<FieldProps, 'children'> &
  Omit<
    ComponentPropsWithoutRef<'textarea'>,
    'children' | 'id' | 'disabled' | 'className' | 'aria-describedby' | 'aria-invalid'
  >;

/**
 * A multi-line text field with its label above and an optional helper or
 * caution line below. It starts 96px tall and grows downward with its
 * content. Pass `maxLength` for a limit, and say it in the hint.
 * `label`, `hint`, `caution`, `disabled`, `id` and `className` go to the
 * Field around it (`className` on its wrapper); every other prop goes to the
 * `textarea`.
 */
export function TextArea({
  label,
  hint,
  caution,
  disabled,
  id,
  'aria-describedby': describedBy,
  className,
  ...props
}: TextAreaProps) {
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
      {(control) => (
        <textarea {...props} {...control} className={`${control.className} text-area`} />
      )}
    </Field>
  );
}
