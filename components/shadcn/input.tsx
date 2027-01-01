'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react';

import { cn } from '@/lib/utils/index';
import {
  blockNonNumericKeys,
  cleanPastedNumber,
  numberFieldDisplay,
  stepNumber,
  stripLeadingZeros,
} from '@/lib/utils/number-input-utils';
import {
  FIELD_BOX_STATES,
  FIELD_INNER,
  FIELD_PLACEHOLDER,
  FIELD_STATES,
  FIELD_SURFACE,
} from './field-styles';

// Extended variants — add new ones here, never edit components/ui/input.tsx
const inputVariants = cva(
  'w-full min-w-0 border text-base outline-none selection:bg-primary selection:text-primary-foreground file:mr-3 file:inline-flex file:cursor-pointer file:items-center file:rounded-sm file:border-0 file:bg-accent file:px-2.5 file:text-xs file:font-medium file:text-accent-foreground disabled:pointer-events-none disabled:cursor-not-allowed',
  {
    variants: {
      variant: {
        default: cn(
          'h-9 px-3 py-1 file:h-6.5 md:text-sm',
          FIELD_SURFACE,
          FIELD_PLACEHOLDER,
          FIELD_STATES
        ),
        marketing:
          'rounded-sm border-stone-200 bg-stone-50 px-4 py-3 text-sm text-zinc-900 transition-[color,box-shadow] placeholder:text-zinc-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 disabled:opacity-50 dark:border-white/8 dark:bg-zinc-800 dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-amber-500 dark:focus:ring-amber-500/20',
        auth: 'h-9 rounded-lg border-zinc-300 bg-white px-3 text-sm text-zinc-900 shadow-xs transition-[color,box-shadow] placeholder:text-zinc-400 focus-visible:border-amber-500 focus-visible:ring-[3px] focus-visible:ring-amber-500/30 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-600',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface InputProps
  extends
    Omit<React.ComponentProps<'input'>, 'prefix'>,
    VariantProps<typeof inputVariants> {
  /**
   * Let a `type="number"` field accept `+` and `-`. Off by default, because
   * almost every numeric field here is a quantity, a cost or a threshold that
   * cannot go below zero. Turn it on for a field whose valid range crosses
   * zero, such as an inspection checklist bound or reading.
   */
  allowSigned?: boolean;
  /**
   * Show an untouched 0 in a number field as an empty field with a "0"
   * placeholder. For a new record, where the 0 is only a starting value. Leave
   * it off where a stored 0 is an answer, such as on an edit form.
   */
  blankZero?: boolean;
  /** A short unit before the value, such as `₹`. */
  prefix?: React.ReactNode;
  /** A short unit after the value, such as `%` or `kg`. */
  suffix?: React.ReactNode;
}

function Input(props: InputProps) {
  const { type, variant, prefix, suffix, allowSigned, blankZero, ...rest } =
    props;
  if (type === 'number') return <NumberInput {...props} />;

  void allowSigned;
  void blankZero;
  if (prefix || suffix) {
    const { className, ...inputProps } = rest;
    return (
      <FieldBox className={className} prefix={prefix} suffix={suffix}>
        <input
          type={type}
          data-slot="input"
          className={cn(FIELD_INNER, FIELD_PLACEHOLDER)}
          {...inputProps}
        />
      </FieldBox>
    );
  }
  return (
    <input
      type={type}
      data-slot="input"
      {...rest}
      className={cn(
        inputVariants({ variant }),
        type === 'range' &&
          'accent-primary h-6 border-0 bg-transparent px-0 shadow-none dark:bg-transparent',
        rest.className
      )}
    />
  );
}

/** The edge and surface around a control that has something beside it. */
function FieldBox({
  className,
  prefix,
  suffix,
  children,
  ...props
}: Omit<React.ComponentProps<'div'>, 'prefix'> & {
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
}) {
  return (
    <div
      data-slot="field-box"
      {...props}
      className={cn(
        'group/field relative flex h-9 w-full min-w-0 items-center gap-1.5 overflow-hidden px-3 text-base md:text-sm',
        FIELD_SURFACE,
        FIELD_BOX_STATES,
        className
      )}
    >
      {prefix && <Affix>{prefix}</Affix>}
      {children}
      {suffix && <Affix>{suffix}</Affix>}
    </div>
  );
}

function Affix({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-hidden
      className="text-muted-foreground shrink-0 text-sm select-none"
    >
      {children}
    </span>
  );
}

/** What the user typed, and the `value` prop that came back for it. */
interface Draft {
  text: string;
}

/**
 * Puts text into an input the way typing does, so React, a controlled value
 * and react-hook-form all hear about it.
 */
function typeInto(input: HTMLInputElement, text: string) {
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value'
  )?.set?.call(input, text);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

function NumberInput({
  className,
  variant,
  allowSigned = false,
  blankZero = false,
  prefix,
  suffix,
  placeholder,
  value,
  required,
  onChange,
  onKeyDown,
  onFocus,
  onPointerDown,
  onClick,
  onPaste,
  onWheel,
  ...props
}: InputProps) {
  // A field bound to a number cannot hold the steps typing goes through: when
  // it is emptied the form stores 0 and the 0 comes back. The field keeps what
  // was typed and shows it while it still means the stored value.
  const [draft, setDraft] = React.useState<Draft | undefined>();
  const [seen, setSeen] = React.useState({ value, draft });
  if (!Object.is(seen.value, value) || seen.draft !== draft) {
    // The value moved without typing (a reset, a computed total), so the
    // typed text no longer speaks for it.
    if (seen.draft === draft && draft && String(value) !== draft.text) {
      setDraft(undefined);
      setSeen({ value, draft: undefined });
    } else {
      setSeen({ value, draft });
    }
  }

  const controlled = value !== undefined;
  const untouchedZero =
    blankZero && !draft && controlled && Number(value) === 0;
  const shown = untouchedZero
    ? ''
    : typeof value === 'number' || typeof value === 'string'
      ? numberFieldDisplay(value, draft?.text)
      : '';
  const firstClick = React.useRef(false);

  const step = (input: HTMLInputElement, direction: 1 | -1, big: boolean) => {
    if (input.disabled || input.readOnly) return;
    const next = stepNumber(input.value, direction * (big ? 10 : 1), {
      step: props.step,
      min: props.min ?? (allowSigned ? undefined : 0),
      max: props.max,
    });
    if (next !== input.value) typeInto(input, next);
  };

  const field = (
    <input
      data-slot="input"
      {...props}
      type="number"
      placeholder={placeholder ?? (blankZero ? '0' : undefined)}
      // A blank that stands for a stored 0 is answered, as the 0 was.
      required={required && !(shown === '' && value === 0 && !draft)}
      {...(controlled ? { value: shown } : {})}
      className={
        variant && variant !== 'default'
          ? cn(inputVariants({ variant }), 'number-field', className)
          : cn(FIELD_INNER, FIELD_PLACEHOLDER, 'number-field tabular-nums')
      }
      onChange={(event) => {
        const cleaned = stripLeadingZeros(event.target.value);
        if (cleaned !== event.target.value) event.target.value = cleaned;
        setDraft({ text: cleaned });
        onChange?.(event);
      }}
      onKeyDown={(event) => {
        blockNonNumericKeys(event, allowSigned);
        onKeyDown?.(event);
        if (event.defaultPrevented || event.altKey || event.metaKey) return;
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault();
          step(
            event.currentTarget,
            event.key === 'ArrowUp' ? 1 : -1,
            event.shiftKey
          );
        }
      }}
      onPointerDown={(event) => {
        firstClick.current = document.activeElement !== event.currentTarget;
        onPointerDown?.(event);
      }}
      onFocus={(event) => {
        event.currentTarget.select();
        onFocus?.(event);
      }}
      onClick={(event) => {
        // The click that gave focus also places a caret, dropping the
        // selection made on focus.
        if (firstClick.current) event.currentTarget.select();
        firstClick.current = false;
        onClick?.(event);
      }}
      onPaste={(event) => {
        onPaste?.(event);
        if (event.defaultPrevented) return;
        const text = event.clipboardData.getData('text');
        const number = cleanPastedNumber(text, allowSigned);
        if (number === text) return;
        event.preventDefault();
        if (number === undefined) return;
        const input = event.currentTarget;
        // insertText respects the selection and undo; number inputs do not
        // expose either any other way.
        if (!document.execCommand?.('insertText', false, number)) {
          typeInto(input, number);
        }
      }}
      onWheel={(event) => {
        // A focused number field takes the wheel as up and down.
        if (document.activeElement === event.currentTarget) {
          event.currentTarget.blur();
        }
        onWheel?.(event);
      }}
    />
  );

  if (variant && variant !== 'default') return field;

  const canStep = !props.disabled && !props.readOnly;
  return (
    <FieldBox
      className={cn(className, canStep && 'pr-7 pointer-coarse:pr-10')}
      prefix={prefix}
      suffix={suffix}
    >
      {field}
      {canStep && <Steppers onStep={step} />}
    </FieldBox>
  );
}

/**
 * The up and down buttons. Out of the tab order and hidden from screen
 * readers, which have the arrow keys on the field itself.
 */
function Steppers({
  onStep,
}: {
  onStep: (input: HTMLInputElement, direction: 1 | -1, big: boolean) => void;
}) {
  return (
    <span
      aria-hidden
      data-slot="number-steppers"
      className="divide-border border-border text-muted-foreground absolute inset-y-0 right-0 flex w-5.5 flex-col divide-y border-l opacity-60 transition-opacity group-focus-within/field:opacity-100 group-hover/field:opacity-100 pointer-coarse:w-8 pointer-coarse:opacity-100"
    >
      {([1, -1] as const).map((direction) => (
        <button
          key={direction}
          type="button"
          tabIndex={-1}
          data-step={direction}
          // Keeps focus, and a phone's keyboard, where they were.
          onPointerDown={(event) => event.preventDefault()}
          onMouseDown={(event) => event.preventDefault()}
          onClick={(event) => {
            const input = event.currentTarget
              .closest('[data-slot=field-box]')
              ?.querySelector('input');
            if (input) onStep(input, direction, event.shiftKey);
          }}
          className="hover:bg-accent hover:text-accent-foreground flex flex-1 touch-manipulation items-center justify-center"
        >
          {direction === 1 ? (
            <ChevronUpIcon className="size-3" />
          ) : (
            <ChevronDownIcon className="size-3" />
          )}
        </button>
      ))}
    </span>
  );
}

export { Input, FieldBox, inputVariants };
