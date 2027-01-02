/**
 * The one look every field shares: text and number inputs, textareas and the
 * date and time pickers. See "Fields" in docs/design-system.md.
 *
 * `FIELD_SURFACE` is the resting look. A bare control adds `FIELD_STATES`; a
 * box that holds its control (a prefix, steppers, a calendar button) adds
 * `FIELD_BOX_STATES`, which reads the same states off the control inside it.
 */
export const FIELD_SURFACE =
  'rounded-lg border border-input bg-card text-foreground shadow-well outline-none transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none dark:bg-background';

export const FIELD_PLACEHOLDER = 'placeholder:text-muted-foreground/85';

export const FIELD_STATES =
  'enabled:not-[[readonly]]:hover:border-primary/70 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25 aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/25 [&[readonly]]:bg-muted [&[readonly]]:shadow-none disabled:cursor-not-allowed disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none dark:[&[readonly]]:bg-muted dark:disabled:bg-muted';

export const FIELD_BOX_STATES =
  'has-[input:enabled:not([readonly])]:hover:border-primary/70 has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring/25 has-[input[aria-invalid=true]]:border-destructive has-[input[aria-invalid=true]:focus-visible]:ring-destructive/25 has-[input[readonly]]:bg-muted has-[input[readonly]]:shadow-none has-[input:disabled]:cursor-not-allowed has-[input:disabled]:border-border has-[input:disabled]:bg-muted has-[input:disabled]:text-muted-foreground has-[input:disabled]:shadow-none';

/** A control inside a field box: the box draws the edge, this draws the text. */
export const FIELD_INNER =
  'h-full min-w-0 flex-1 bg-transparent text-inherit outline-none [font-size:inherit] [text-align:inherit] disabled:cursor-not-allowed';

/** A checkbox or radio: the same edge, hover and focus as a field. */
export const MARK_STATES =
  'size-4.5 cursor-pointer bg-card shadow-well transition-[color,background-color,border-color,box-shadow] duration-150 enabled:hover:border-primary focus-visible:ring-ring/25 motion-reduce:transition-none dark:bg-background';
