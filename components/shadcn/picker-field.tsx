'use client';

import * as React from 'react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils/index';
import { Button } from './button';
import { FIELD_INNER, FIELD_PLACEHOLDER } from './field-styles';
import { FieldBox } from './input';
import { Popover, PopoverAnchor, PopoverContent } from './popover';

/** What every picker takes from a form, whatever it picks. */
export interface PickerProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  name?: string;
  /** Earliest and latest value, in the same shape as `value`. */
  min?: string;
  max?: string;
  /**
   * Offer Clear and accept an emptied field. Off for a field whose form cannot
   * hold an empty value; such a field goes back to its last value instead.
   */
  clearable?: boolean;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  className?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
}

/** How one kind of value is shown, read and checked. */
export interface PickerFormat {
  display: (value: string) => string;
  /** `finished` is false while the text is still being typed. */
  parse: (text: string, finished: boolean) => string | undefined;
  accepts: (value: string) => boolean;
  /** Said when the text is not a value, such as "Enter a date like ...". */
  hint: string;
}

const COARSE = '(pointer: coarse)';
const unsubscribe = () => {};
const noSubscribe = () => unsubscribe;

/** Touch screens open the picker and leave the on-screen keyboard closed. */
function useCoarsePointer(): boolean {
  return React.useSyncExternalStore(
    noSubscribe,
    () => globalThis.matchMedia?.(COARSE).matches ?? false,
    () => false
  );
}

/**
 * A text field that holds a formatted value and can be typed into. The value
 * is reported as soon as the text is a whole one; text that never becomes one
 * goes back to the last value on leaving the field.
 */
export function PickerInput({
  value,
  onChange,
  format,
  clearable = true,
  onStep,
  onOpen,
  onEnter,
  onKeyDown,
  onBlur,
  className,
  ...props
}: Omit<React.ComponentProps<'input'>, 'value' | 'onChange' | 'onSelect'> & {
  value: string;
  onChange: (value: string) => void;
  format: PickerFormat;
  clearable?: boolean;
  onStep?: (direction: 1 | -1, big: boolean) => void;
  /** Called by a click, or by the down arrow with `toGrid` set. */
  onOpen: (toGrid: boolean) => void;
  /** Returns true when Enter was used up, so the form is not submitted. */
  onEnter?: () => boolean;
}) {
  const coarse = useCoarsePointer();
  const [draft, setDraft] = React.useState<{ text: string; value: string }>();
  // A value picked or reset elsewhere replaces half-typed text.
  const typing = draft && draft.value === value ? draft.text : undefined;
  const shown = typing ?? format.display(value);

  const parsed = typing ? format.parse(typing, true) : undefined;
  const refused = parsed !== undefined && !format.accepts(parsed);
  const unread = Boolean(typing?.trim()) && parsed === undefined;
  const ref = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    ref.current?.setCustomValidity(refused || unread ? format.hint : '');
  }, [refused, unread, format.hint]);

  const report = (text: string, finished: boolean) => {
    const trimmed = text.trim();
    let next = value;
    if (trimmed === '') {
      if (clearable) next = '';
    } else {
      const read = format.parse(trimmed, finished);
      if (read !== undefined && format.accepts(read)) next = read;
    }
    setDraft(finished ? undefined : { text, value: next });
    if (next !== value) onChange(next);
  };

  const inert = props.disabled || props.readOnly;
  return (
    <input
      type="text"
      autoComplete="off"
      data-slot="picker-input"
      inputMode={coarse ? 'none' : undefined}
      {...props}
      ref={ref}
      value={shown}
      aria-invalid={refused || props['aria-invalid'] || undefined}
      className={cn(FIELD_INNER, FIELD_PLACEHOLDER, 'tabular-nums', className)}
      onChange={(event) => report(event.target.value, false)}
      onClick={() => !inert && onOpen(false)}
      onBlur={(event) => {
        if (typing !== undefined) report(typing, true);
        onBlur?.(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || inert) return;
        if (event.key === 'Enter') {
          if (typing !== undefined) report(typing, true);
          if (onEnter?.()) event.preventDefault();
        } else if (event.key === 'ArrowDown' && (event.altKey || !onStep)) {
          event.preventDefault();
          onOpen(true);
        } else if (
          onStep &&
          (event.key === 'ArrowDown' || event.key === 'ArrowUp')
        ) {
          event.preventDefault();
          onStep(event.key === 'ArrowUp' ? 1 : -1, event.shiftKey);
        }
      }}
    />
  );
}

/** Open state of a picker's popover, and where its focus goes. */
export function usePickerPopover() {
  const [open, setOpen] = React.useState(false);
  const toGrid = React.useRef(false);
  const box = React.useRef<HTMLDivElement>(null);
  const content = React.useRef<HTMLDivElement>(null);

  const focusGrid = () => {
    const panel = content.current;
    (
      panel?.querySelector<HTMLElement>(
        '[data-picker-focus], [data-slot=calendar] button[tabindex="0"]'
      ) ?? panel
    )?.focus();
  };

  return {
    open,
    setOpen,
    box,
    content,
    show: (grid: boolean) => {
      toGrid.current = grid;
      if (open && grid) focusGrid();
      setOpen(true);
    },
    onOpenAutoFocus: (event: Event) => {
      event.preventDefault();
      if (toGrid.current) focusGrid();
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault();
      // Focus that was in the popover goes back to the field. Focus the user
      // has already put elsewhere stays there. On touch the button takes it,
      // so the keyboard does not appear.
      const active = document.activeElement;
      if (active && active !== document.body) return;
      const coarse = globalThis.matchMedia?.(COARSE).matches;
      box.current
        ?.querySelector<HTMLElement>(coarse ? 'button' : 'input')
        ?.focus();
    },
  };
}

/** The field's box, its button and the popover that hangs from it. */
export function PickerFrame({
  popover,
  icon: Icon,
  buttonLabel,
  panelLabel,
  inert,
  className,
  children,
  panel,
}: {
  popover: ReturnType<typeof usePickerPopover>;
  icon: LucideIcon;
  buttonLabel: string;
  panelLabel: string;
  inert?: boolean;
  className?: string;
  /** The typed input or inputs. */
  children: React.ReactNode;
  panel: React.ReactNode;
}) {
  const { open, setOpen, box, content, show } = popover;
  const keepInside = (event: Event) => {
    // The field belongs to the picker: typing in it must not close it.
    if (box.current?.contains(event.target as Node)) event.preventDefault();
  };
  return (
    <Popover open={open && !inert} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <FieldBox ref={box} className={cn('pr-9', className)}>
          {children}
          <button
            type="button"
            tabIndex={-1}
            disabled={inert}
            aria-label={buttonLabel}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => (open ? setOpen(false) : show(true))}
            className="text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:ring-ring absolute inset-y-0.5 right-0.5 grid w-8 place-items-center rounded-sm outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50"
          >
            <Icon aria-hidden className="size-4" />
          </button>
        </FieldBox>
      </PopoverAnchor>
      <PopoverContent
        ref={content}
        align="start"
        collisionPadding={8}
        aria-label={panelLabel}
        className="w-auto max-w-[calc(100vw-1rem)] p-3"
        onOpenAutoFocus={popover.onOpenAutoFocus}
        onCloseAutoFocus={popover.onCloseAutoFocus}
        onInteractOutside={keepInside}
      >
        {panel}
      </PopoverContent>
    </Popover>
  );
}

/** The row of quick actions under a picker's panel. */
export function PickerFooter({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-3 flex items-center gap-1 border-t pt-2">{children}</div>
  );
}

export function PickerAction({
  className,
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={cn('text-primary h-8 px-2.5', className)}
      {...props}
    />
  );
}

/** One choice in a {@link PickerGrid}. */
export interface GridChoice {
  key: string | number;
  label: string;
  /** Read out instead of the label, such as "January 2027". */
  name?: string;
  selected?: boolean;
  disabled?: boolean;
}

/**
 * A grid of choices: months, years, hours or minutes. One tab stop, with the
 * arrow keys moving inside it.
 */
export function PickerGrid({
  label,
  columns,
  choices,
  onPick,
  initialFocus,
  className,
}: {
  label: string;
  columns: number;
  choices: GridChoice[];
  onPick: (key: GridChoice['key']) => void;
  /** This grid takes focus when the popover opens from the keyboard. */
  initialFocus?: boolean;
  className?: string;
}) {
  const stop =
    choices.find((c) => c.selected && !c.disabled) ??
    choices.find((c) => !c.disabled);
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('grid gap-1', className)}
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      onKeyDown={(event) => {
        const moves: Record<string, number> = {
          ArrowLeft: -1,
          ArrowRight: 1,
          ArrowUp: -columns,
          ArrowDown: columns,
        };
        const move = moves[event.key];
        if (!move) return;
        event.preventDefault();
        const buttons = [
          ...event.currentTarget.querySelectorAll<HTMLElement>('button'),
        ];
        const at = buttons.indexOf(event.target as HTMLElement);
        buttons[at + move]?.focus();
      }}
    >
      {choices.map((choice) => (
        <button
          key={choice.key}
          type="button"
          tabIndex={choice === stop ? 0 : -1}
          data-picker-focus={initialFocus && choice === stop ? '' : undefined}
          aria-label={choice.name}
          aria-pressed={choice.selected ?? false}
          aria-disabled={choice.disabled || undefined}
          onClick={() => !choice.disabled && onPick(choice.key)}
          className={cn(
            'hover:bg-accent hover:text-accent-foreground focus-visible:ring-ring/50 h-9 min-w-9 touch-manipulation rounded-lg px-1.5 text-sm tabular-nums transition-colors outline-none focus-visible:ring-[3px] pointer-coarse:h-10',
            choice.selected &&
              'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground font-medium',
            choice.disabled &&
              'text-muted-foreground cursor-not-allowed opacity-50 hover:bg-transparent'
          )}
        >
          {choice.label}
        </button>
      ))}
    </div>
  );
}
