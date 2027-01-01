'use client';

import {
  DatePicker,
  type DatePickerProps,
} from '@/components/shadcn/date-picker';
import { FormField } from './form-field';

export interface DateFieldProps<K extends string> extends Omit<
  DatePickerProps,
  'value' | 'onChange' | 'name' | 'className'
> {
  /** Field label text. */
  label: string;
  /** Field key; used as the control `id` and passed back to `set`. */
  name: K;
  /** Current value, formatted `yyyy-MM-dd`. */
  value: string;
  /** Updater from `useEntityForm`; called with `(name, nextValue)`. */
  set: (field: K, value: string) => void;
  /** Error message; also toggles the red border. */
  error?: string;
  /** Renders the required asterisk. */
  required?: boolean;
  /** Wrapper classes for grid placement (e.g. `md:col-span-2`). */
  className?: string;
}

/**
 * DateField
 *
 * A labelled `DatePicker` wired to `useEntityForm`.
 */
export function DateField<K extends string>({
  label,
  name,
  value,
  set,
  error,
  required,
  className,
  id,
  ...props
}: DateFieldProps<K>) {
  const fieldId = id ?? name;
  return (
    <FormField
      label={label}
      htmlFor={fieldId}
      required={required}
      error={error}
      className={className}
    >
      <DatePicker
        id={fieldId}
        value={value}
        onChange={(next) => set(name, next)}
        aria-invalid={error ? true : undefined}
        {...props}
      />
    </FormField>
  );
}
