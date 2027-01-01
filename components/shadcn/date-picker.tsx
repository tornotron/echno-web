'use client';

import * as React from 'react';
import { CalendarIcon } from 'lucide-react';
import { dateMatchModifiers, type Matcher } from 'react-day-picker';

import {
  displayDate,
  displayMonth,
  fromIsoDate,
  parseTypedDate,
  parseTypedMonth,
  rangePresets,
  toIsoDate,
  withinBounds,
  type DateRangeValue,
} from '@/lib/utils/picker-utils';
import { CalendarPanel, MonthPanel } from './calendar-panel';
import {
  PickerAction,
  PickerFooter,
  PickerFrame,
  PickerInput,
  usePickerPopover,
  type PickerFormat,
  type PickerProps,
} from './picker-field';

/** "on or after 01 Jan 2027", for the message on a refused date. */
export function boundsText(
  min: string | undefined,
  max: string | undefined,
  display: (value: string) => string
): string {
  if (min && max) return ` between ${display(min)} and ${display(max)}`;
  if (min) return ` on or after ${display(min)}`;
  return max ? ` on or before ${display(max)}` : '';
}

/** How a day is shown, read and checked against a picker's limits. */
export function dateFormat(
  min?: string,
  max?: string,
  disabledDays?: Matcher | Matcher[]
): PickerFormat {
  return {
    display: displayDate,
    parse: parseTypedDate,
    accepts: (value) => {
      const day = fromIsoDate(value);
      return (
        day !== undefined &&
        withinBounds(value, min, max) &&
        !(disabledDays && dateMatchModifiers(day, disabledDays))
      );
    },
    hint: `Enter a date${boundsText(min, max, displayDate)}, such as ${displayDate(toIsoDate(new Date()))}.`,
  };
}

export interface DatePickerProps extends PickerProps {
  /** Days that cannot be chosen, such as weekends. */
  disabledDays?: Matcher | Matcher[];
}

/**
 * A calendar day. The value is `yyyy-MM-dd`, or an empty string, exactly as a
 * native date input holds it. Type a date or pick one.
 */
export function DatePicker({
  value,
  onChange,
  min,
  max,
  disabledDays,
  clearable = true,
  placeholder = 'dd mmm yyyy',
  className,
  name,
  ...field
}: DatePickerProps) {
  const popover = usePickerPopover();
  const format = dateFormat(min, max, disabledDays);
  const today = toIsoDate(new Date());
  const pick = (next: string) => {
    if (next !== value) onChange(next);
    popover.setOpen(false);
  };
  return (
    <PickerFrame
      popover={popover}
      icon={CalendarIcon}
      buttonLabel="Open calendar"
      panelLabel="Choose a date"
      inert={field.disabled || field.readOnly}
      className={className}
      panel={
        <>
          <CalendarPanel
            selected={{ from: fromIsoDate(value) }}
            onPick={(day) => pick(toIsoDate(day))}
            min={min}
            max={max}
            disabledDays={disabledDays}
          />
          <PickerFooter>
            <PickerAction
              disabled={!format.accepts(today)}
              onClick={() => pick(today)}
            >
              Today
            </PickerAction>
            {clearable && value && (
              <PickerAction
                className="text-muted-foreground ml-auto"
                onClick={() => pick('')}
              >
                Clear
              </PickerAction>
            )}
          </PickerFooter>
        </>
      }
    >
      <PickerInput
        {...field}
        value={value}
        onChange={onChange}
        format={format}
        clearable={clearable}
        placeholder={placeholder}
        onOpen={popover.show}
        onEnter={() => {
          popover.setOpen(false);
          return popover.open;
        }}
      />
      {name && <input type="hidden" name={name} value={value} />}
    </PickerFrame>
  );
}

/** A month of a year. The value is `yyyy-MM`, or an empty string. */
export function MonthPicker({
  value,
  onChange,
  min,
  max,
  clearable = true,
  placeholder = 'mmm yyyy',
  className,
  name,
  ...field
}: PickerProps) {
  const popover = usePickerPopover();
  const accepts = (month: string) => withinBounds(month, min, max);
  const thisMonth = toIsoDate(new Date()).slice(0, 7);
  const pick = (next: string) => {
    if (next !== value) onChange(next);
    popover.setOpen(false);
  };
  return (
    <PickerFrame
      popover={popover}
      icon={CalendarIcon}
      buttonLabel="Open months"
      panelLabel="Choose a month"
      inert={field.disabled || field.readOnly}
      className={className}
      panel={
        <>
          <MonthPanel
            key={value}
            selected={value}
            shown={fromIsoDate(`${value}-01`) ?? new Date()}
            onPick={pick}
            min={min}
            max={max}
          />
          <PickerFooter>
            <PickerAction
              disabled={!accepts(thisMonth)}
              onClick={() => pick(thisMonth)}
            >
              This month
            </PickerAction>
            {clearable && value && (
              <PickerAction
                className="text-muted-foreground ml-auto"
                onClick={() => pick('')}
              >
                Clear
              </PickerAction>
            )}
          </PickerFooter>
        </>
      }
    >
      <PickerInput
        {...field}
        value={value}
        onChange={onChange}
        format={{
          display: displayMonth,
          parse: parseTypedMonth,
          accepts,
          hint: `Enter a month${boundsText(min, max, displayMonth)}, such as ${displayMonth(thisMonth)}.`,
        }}
        clearable={clearable}
        placeholder={placeholder}
        onOpen={popover.show}
        onEnter={() => {
          popover.setOpen(false);
          return popover.open;
        }}
      />
      {name && <input type="hidden" name={name} value={value} />}
    </PickerFrame>
  );
}

export interface DateRangePickerProps {
  from: string;
  to: string;
  /** Called with both ends, so one filter change makes one request. */
  onChange: (range: DateRangeValue) => void;
  min?: string;
  max?: string;
  clearable?: boolean;
  disabled?: boolean;
  className?: string;
  fromId?: string;
  toId?: string;
  fromLabel?: string;
  toLabel?: string;
}

/**
 * A From and To pair in one field. Both ends are `yyyy-MM-dd` or empty, can be
 * typed on their own, and share one calendar with ready-made ranges. An end
 * moved past the other takes the other with it, so a range never runs
 * backwards.
 */
export function DateRangePicker({
  from,
  to,
  onChange,
  min,
  max,
  clearable = true,
  disabled,
  className,
  fromId,
  toId,
  fromLabel = 'From date',
  toLabel = 'To date',
}: DateRangePickerProps) {
  const popover = usePickerPopover();
  const [end, setEnd] = React.useState<'from' | 'to'>('from');
  const format = dateFormat(min, max);

  const change = (which: 'from' | 'to', next: string) => {
    const range = { from, to, [which]: next };
    if (range.from && range.to && range.from > range.to) {
      const other = which === 'from' ? 'to' : 'from';
      range[other] = clearable ? '' : next;
    }
    onChange(range);
  };
  const pick = (day: Date) => {
    const next = toIsoDate(day);
    if (end === 'from' || (from && next < from)) {
      change('from', next);
      setEnd('to');
    } else {
      change('to', next);
      setEnd('from');
      popover.setOpen(false);
    }
  };
  const choose = (range: DateRangeValue) => {
    onChange(range);
    popover.setOpen(false);
  };

  const input = (which: 'from' | 'to') => (
    <PickerInput
      id={which === 'from' ? fromId : toId}
      aria-label={which === 'from' ? fromLabel : toLabel}
      value={which === 'from' ? from : to}
      onChange={(next) => change(which, next)}
      format={format}
      clearable={clearable}
      disabled={disabled}
      placeholder={which === 'from' ? 'From' : 'To'}
      onFocus={() => setEnd(which)}
      onOpen={popover.show}
      onEnter={() => {
        popover.setOpen(false);
        return popover.open;
      }}
    />
  );

  const presets = rangePresets(new Date()).filter(
    ({ range }) => format.accepts(range.from) && format.accepts(range.to)
  );
  return (
    <PickerFrame
      popover={popover}
      icon={CalendarIcon}
      buttonLabel="Open calendar"
      panelLabel="Choose a date range"
      inert={disabled}
      className={className}
      panel={
        <div className="flex flex-col gap-3 sm:flex-row">
          <div>
            <p
              aria-live="polite"
              className="text-muted-foreground mb-2 text-xs"
            >
              {end === 'from' ? 'Pick the first day' : 'Pick the last day'}
            </p>
            <CalendarPanel
              range
              selected={{ from: fromIsoDate(from), to: fromIsoDate(to) }}
              shown={fromIsoDate(end === 'to' && to ? to : from || to)}
              onPick={pick}
              min={min}
              max={max}
            />
          </div>
          <div className="flex max-w-[17.25rem] flex-wrap content-start gap-1 border-t pt-2 sm:flex-col sm:items-start sm:border-t-0 sm:border-l sm:pt-0 sm:pl-3">
            {presets.map(({ label, range }) => (
              <PickerAction key={label} onClick={() => choose(range)}>
                {label}
              </PickerAction>
            ))}
            {clearable && (from || to) && (
              <PickerAction
                className="text-muted-foreground"
                onClick={() => choose({ from: '', to: '' })}
              >
                Clear
              </PickerAction>
            )}
          </div>
        </div>
      }
    >
      {input('from')}
      <span aria-hidden className="text-muted-foreground">
        –
      </span>
      {input('to')}
    </PickerFrame>
  );
}
