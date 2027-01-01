'use client';

import * as React from 'react';
import { CalendarClockIcon, ClockIcon } from 'lucide-react';
import type { Matcher } from 'react-day-picker';

import {
  displayDateTime,
  displayTime,
  fromIsoDate,
  joinTime,
  parseTypedDateTime,
  parseTypedTime,
  splitTime,
  toIsoDate,
  withinBounds,
} from '@/lib/utils/picker-utils';
import { cn } from '@/lib/utils/index';
import { CalendarPanel } from './calendar-panel';
import { boundsText, dateFormat } from './date-picker';
import {
  PickerAction,
  PickerFooter,
  PickerFrame,
  PickerGrid,
  PickerInput,
  usePickerPopover,
  type PickerProps,
} from './picker-field';

const DAY_MINUTES = 24 * 60;

const nowTime = () => {
  const now = new Date();
  return joinTime(now.getHours(), now.getMinutes());
};

/** An hour on the clock face as an hour of the day. */
const hourOf = (clock: number, pm: boolean) => (clock % 12) + (pm ? 12 : 0);

/** Hours, minutes in fives, and the half of the day. */
function TimePanel({
  value,
  onPick,
  accepts,
}: {
  value: string;
  onPick: (time: string) => void;
  accepts: (time: string) => boolean;
}) {
  const time = splitTime(value);
  const hour = time?.hour ?? 9;
  const minute = time?.minute ?? 0;
  const afternoon = hour >= 12;
  // An hour stays open while any of its minutes can be chosen.
  const hourOpen = (h: number) =>
    accepts(joinTime(h, minute)) ||
    accepts(joinTime(h, 0)) ||
    accepts(joinTime(h, 59));
  /** Takes the hour, moving the minute only when the bounds need it. */
  const pickHour = (h: number) => {
    const minutes = [minute, ...Array.from({ length: 60 }, (_, m) => m)];
    const open = minutes.find((m) => accepts(joinTime(h, m)));
    if (open !== undefined) onPick(joinTime(h, open));
  };
  return (
    <div className="w-[17.25rem] space-y-3 pointer-coarse:w-[19rem]">
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-muted-foreground text-xs font-medium">
            Hour
          </span>
          <PickerGrid
            label="Half of the day"
            columns={2}
            className="bg-muted rounded-lg p-0.5"
            choices={[false, true].map((pm) => ({
              key: pm ? 'PM' : 'AM',
              label: pm ? 'PM' : 'AM',
              selected: time !== undefined && afternoon === pm,
              disabled: !hourOpen((hour % 12) + (pm ? 12 : 0)),
            }))}
            onPick={(half) => pickHour((hour % 12) + (half === 'PM' ? 12 : 0))}
          />
        </div>
        <PickerGrid
          label="Hour"
          columns={6}
          initialFocus
          choices={Array.from({ length: 12 }, (_, i) => ({
            key: i + 1,
            label: String(i + 1),
            name: `${i + 1} ${afternoon ? 'PM' : 'AM'}`,
            selected: time !== undefined && (hour % 12 || 12) === i + 1,
            disabled: !hourOpen(hourOf(i + 1, afternoon)),
          }))}
          onPick={(clock) => pickHour(hourOf(Number(clock), afternoon))}
        />
      </div>
      <div>
        <span className="text-muted-foreground mb-1.5 block text-xs font-medium">
          Minute
        </span>
        <PickerGrid
          label="Minute"
          columns={6}
          choices={Array.from({ length: 12 }, (_, i) => {
            const m = i * 5;
            return {
              key: m,
              label: String(m).padStart(2, '0'),
              name: `${m} minutes`,
              selected: time?.minute === m,
              disabled: !accepts(joinTime(hour, m)),
            };
          })}
          onPick={(m) => onPick(joinTime(hour, Number(m)))}
        />
      </div>
    </div>
  );
}

/**
 * A time of day. The value is `HH:mm`, or an empty string, as a native time
 * input holds it. The arrow keys move it by five minutes, or an hour with
 * Shift; any minute can be typed.
 */
export function TimePicker({
  value,
  onChange,
  min,
  max,
  clearable = true,
  placeholder = 'hh:mm AM',
  className,
  name,
  ...field
}: PickerProps) {
  const popover = usePickerPopover();
  const accepts = (time: string) => withinBounds(time, min, max);
  const clock = splitTime(value);
  const step = (direction: 1 | -1, big: boolean) => {
    const start = splitTime(value || nowTime())!;
    const by = big ? 60 : 5;
    const at = start.hour * 60 + start.minute;
    const moved = big
      ? at + direction * by
      : direction === 1
        ? Math.floor(at / by) * by + by
        : Math.ceil(at / by) * by - by;
    const wrapped = (moved + DAY_MINUTES) % DAY_MINUTES;
    const next = joinTime(Math.floor(wrapped / 60), wrapped % 60);
    if (accepts(next)) onChange(next);
  };
  return (
    <PickerFrame
      popover={popover}
      icon={ClockIcon}
      buttonLabel="Open time choices"
      panelLabel="Choose a time"
      inert={field.disabled || field.readOnly}
      className={className}
      panel={
        <>
          <TimePanel value={value} onPick={onChange} accepts={accepts} />
          <PickerFooter>
            <PickerAction
              disabled={!accepts(nowTime())}
              onClick={() => onChange(nowTime())}
            >
              Now
            </PickerAction>
            {clearable && value && (
              <PickerAction
                className="text-muted-foreground"
                onClick={() => {
                  onChange('');
                  popover.setOpen(false);
                }}
              >
                Clear
              </PickerAction>
            )}
            <PickerAction
              className="ml-auto"
              onClick={() => popover.setOpen(false)}
            >
              Done
            </PickerAction>
          </PickerFooter>
        </>
      }
    >
      <PickerInput
        {...field}
        value={clock ? joinTime(clock.hour, clock.minute) : ''}
        onChange={onChange}
        format={{
          display: displayTime,
          parse: parseTypedTime,
          accepts,
          hint: `Enter a time${boundsText(min, max, displayTime)}, such as 09:30 AM.`,
        }}
        clearable={clearable}
        placeholder={placeholder}
        onStep={step}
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

/**
 * A day and a time. The value is `yyyy-MM-ddTHH:mm`, or an empty string, as a
 * native `datetime-local` input holds it. Picking a day before a time starts
 * from the time it is now.
 */
export function DateTimePicker({
  value,
  onChange,
  min,
  max,
  disabledDays,
  clearable = true,
  placeholder = 'dd mmm yyyy, hh:mm AM',
  className,
  name,
  ...field
}: PickerProps & { disabledDays?: Matcher | Matcher[] }) {
  const popover = usePickerPopover();
  const [view, setView] = React.useState<'date' | 'time'>('date');
  const [day = '', time = ''] = value.split('T');
  const days = dateFormat(min?.slice(0, 10), max?.slice(0, 10), disabledDays);
  const accepts = (next: string) =>
    days.accepts(next.slice(0, 10)) && withinBounds(next, min, max);

  /** Joins a day and time, held inside the bounds. */
  const joined = (nextDay: string, nextTime: string) => {
    const next = `${nextDay}T${nextTime}`;
    if (min && next < min) return min.slice(0, 16);
    return max && next > max ? max.slice(0, 16) : next;
  };
  const show = (grid: boolean) => {
    if (!popover.open) setView('date');
    popover.show(grid);
  };
  return (
    <PickerFrame
      popover={{ ...popover, show }}
      icon={CalendarClockIcon}
      buttonLabel="Open calendar"
      panelLabel="Choose a date and time"
      inert={field.disabled || field.readOnly}
      className={className}
      panel={
        <>
          <div
            role="group"
            aria-label="Date or time"
            className="bg-muted mb-3 grid grid-cols-2 gap-0.5 rounded-lg p-0.5"
          >
            {(['date', 'time'] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={view === option}
                onClick={() => setView(option)}
                className={cn(
                  'text-muted-foreground focus-visible:ring-ring h-8 rounded-sm text-sm font-medium outline-none focus-visible:ring-2',
                  view === option && 'bg-card text-foreground shadow-xs'
                )}
              >
                {option === 'date' ? 'Date' : 'Time'}
              </button>
            ))}
          </div>
          {view === 'date' ? (
            <CalendarPanel
              selected={{ from: fromIsoDate(day) }}
              onPick={(picked) => {
                onChange(joined(toIsoDate(picked), time || nowTime()));
                setView('time');
              }}
              min={min}
              max={max}
              disabledDays={disabledDays}
            />
          ) : (
            <TimePanel
              value={time}
              onPick={(next) =>
                onChange(joined(day || toIsoDate(new Date()), next))
              }
              accepts={(next) =>
                accepts(`${day || toIsoDate(new Date())}T${next}`)
              }
            />
          )}
          <PickerFooter>
            <PickerAction
              disabled={!accepts(`${toIsoDate(new Date())}T${nowTime()}`)}
              onClick={() => onChange(`${toIsoDate(new Date())}T${nowTime()}`)}
            >
              Now
            </PickerAction>
            {clearable && value && (
              <PickerAction
                className="text-muted-foreground"
                onClick={() => {
                  onChange('');
                  popover.setOpen(false);
                }}
              >
                Clear
              </PickerAction>
            )}
            <PickerAction
              className="ml-auto"
              onClick={() => popover.setOpen(false)}
            >
              Done
            </PickerAction>
          </PickerFooter>
        </>
      }
    >
      <PickerInput
        {...field}
        value={value.slice(0, 16)}
        onChange={onChange}
        format={{
          display: displayDateTime,
          parse: parseTypedDateTime,
          accepts,
          hint: `Enter a date and time${boundsText(min, max, displayDateTime)}, such as 01 Jan 2027, 09:30 AM.`,
        }}
        clearable={clearable}
        placeholder={placeholder}
        onOpen={show}
        onEnter={() => {
          popover.setOpen(false);
          return popover.open;
        }}
      />
      {name && <input type="hidden" name={name} value={value} />}
    </PickerFrame>
  );
}
