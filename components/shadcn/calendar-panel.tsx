'use client';

import * as React from 'react';
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from 'lucide-react';
import { format } from 'date-fns';
import type { Matcher } from 'react-day-picker';

import { cn } from '@/lib/utils/index';
import { fromIsoDate } from '@/lib/utils/picker-utils';
import { Button } from './button';
import { Calendar } from './calendar';
import { PickerGrid } from './picker-field';

const MONTH_NAMES = Array.from({ length: 12 }, (_, month) =>
  format(new Date(2027, month, 1), 'MMMM')
);
const YEARS_SHOWN = 12;
/** The widest a day grid gets, so the panel keeps its width between views. */
const PANEL_WIDTH = 'w-[17.25rem] pointer-coarse:w-[19rem]';

interface PanelHeaderProps {
  title: string;
  /** What pressing the title does, read out after it. */
  titleHint?: string;
  onTitle?: () => void;
  unit: string;
  canGoBack: boolean;
  canGoOn: boolean;
  onMove: (direction: 1 | -1) => void;
}

function PanelHeader({
  title,
  titleHint,
  onTitle,
  unit,
  canGoBack,
  canGoOn,
  onMove,
}: PanelHeaderProps) {
  const arrow = (direction: 1 | -1, enabled: boolean) => (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="size-8 pointer-coarse:size-10"
      aria-label={`${direction === 1 ? 'Next' : 'Previous'} ${unit}`}
      disabled={!enabled}
      onClick={() => onMove(direction)}
    >
      {direction === 1 ? (
        <ChevronRightIcon className="size-4" />
      ) : (
        <ChevronLeftIcon className="size-4" />
      )}
    </Button>
  );
  return (
    <div className="mb-2 flex items-center justify-between">
      {arrow(-1, canGoBack)}
      {onTitle ? (
        <Button
          type="button"
          variant="ghost"
          className="h-8 gap-1 px-2.5 font-semibold pointer-coarse:h-10"
          onClick={onTitle}
          aria-label={`${title}, ${titleHint}`}
        >
          <span aria-live="polite">{title}</span>

          <ChevronDownIcon
            aria-hidden
            className="text-muted-foreground size-3.5"
          />
        </Button>
      ) : (
        <span aria-live="polite" className="text-sm font-semibold">
          {title}
        </span>
      )}
      {arrow(1, canGoOn)}
    </div>
  );
}

/** Months of a year, with a second view to jump between years. */
export function MonthPanel({
  selected,
  shown,
  onPick,
  min,
  max,
}: {
  /** The chosen month as `yyyy-MM`. */
  selected?: string;
  /** The day whose year is shown first. */
  shown: Date;
  onPick: (month: string) => void;
  /** Bounds as `yyyy-MM` or `yyyy-MM-dd`. */
  min?: string;
  max?: string;
}) {
  const [year, setYear] = React.useState(shown.getFullYear());
  const [pickingYear, setPickingYear] = React.useState(false);
  const [firstYear, setFirstYear] = React.useState(
    year - Math.floor(YEARS_SHOWN / 2)
  );
  const minYear = min ? Number(min.slice(0, 4)) : 1900;
  const maxYear = max ? Number(max.slice(0, 4)) : 2199;

  if (pickingYear) {
    const lastYear = firstYear + YEARS_SHOWN - 1;
    return (
      <div className={PANEL_WIDTH}>
        <PanelHeader
          title={`${firstYear} – ${lastYear}`}
          unit="years"
          canGoBack={firstYear > minYear}
          canGoOn={lastYear < maxYear}
          onMove={(d) => setFirstYear(firstYear + d * YEARS_SHOWN)}
        />
        <PickerGrid
          label="Year"
          columns={3}
          initialFocus
          choices={Array.from({ length: YEARS_SHOWN }, (_, i) => ({
            key: firstYear + i,
            label: String(firstYear + i),
            selected: firstYear + i === year,
            disabled: firstYear + i < minYear || firstYear + i > maxYear,
          }))}
          onPick={(next) => {
            setYear(Number(next));
            setPickingYear(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className={PANEL_WIDTH}>
      <PanelHeader
        title={String(year)}
        titleHint="choose a year"
        onTitle={() => {
          setFirstYear(year - Math.floor(YEARS_SHOWN / 2));
          setPickingYear(true);
        }}
        unit="year"
        canGoBack={year > minYear}
        canGoOn={year < maxYear}
        onMove={(d) => setYear(year + d)}
      />
      <PickerGrid
        label="Month"
        columns={3}
        initialFocus
        choices={MONTH_NAMES.map((name, i) => {
          const key = `${year}-${String(i + 1).padStart(2, '0')}`;
          return {
            key,
            label: name.slice(0, 3),
            name: `${name} ${year}`,
            selected: key === selected,
            disabled:
              (min ? key < min.slice(0, 7) : false) ||
              (max ? key > max.slice(0, 7) : false),
          };
        })}
        onPick={(month) => onPick(String(month))}
      />
    </div>
  );
}

export interface CalendarPanelProps {
  /** One day, or the two ends of a range. */
  selected: { from?: Date; to?: Date };
  range?: boolean;
  onPick: (day: Date) => void;
  min?: string;
  max?: string;
  /** Days that cannot be chosen, besides those outside the bounds. */
  disabledDays?: Matcher | Matcher[];
  /** Opens on this day's month when nothing is selected. */
  shown?: Date;
}

/** A month of days, with a jump to any month and year from its title. */
export function CalendarPanel({
  selected,
  range,
  onPick,
  min,
  max,
  disabledDays,
  shown,
}: CalendarPanelProps) {
  const first = fromIsoDate(min);
  const last = fromIsoDate(max);
  const [month, setMonth] = React.useState(() => {
    const start = shown ?? selected.from ?? selected.to ?? new Date();
    if (first && start < first) return first;
    return last && start > last ? last : start;
  });
  const [pickingMonth, setPickingMonth] = React.useState(false);

  // Typing a date, or choosing Today, turns the page to it.
  const target = (shown ?? selected.from)?.getTime();
  const [followed, setFollowed] = React.useState(target);
  if (target !== followed) {
    setFollowed(target);
    if (target !== undefined) setMonth(new Date(target));
  }

  if (pickingMonth) {
    return (
      <MonthPanel
        shown={month}
        selected={format(month, 'yyyy-MM')}
        min={min}
        max={max}
        onPick={(next) => {
          setMonth(fromIsoDate(`${next}-01`) ?? month);
          setPickingMonth(false);
        }}
      />
    );
  }

  const off: Matcher[] = [
    ...(first ? [{ before: first }] : []),
    ...(last ? [{ after: last }] : []),
    ...(disabledDays ? [disabledDays].flat() : []),
  ];
  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1);
  const nextStart = new Date(month.getFullYear(), month.getMonth() + 1, 1);
  const shared = {
    month,
    onMonthChange: setMonth,
    weekStartsOn: 1,
    hideNavigation: true,
    startMonth: first,
    endMonth: last,
    disabled: off,
    className:
      'p-0 [--cell-size:--spacing(9)] pointer-coarse:[--cell-size:--spacing(10)]',
    classNames: {
      root: 'w-full',
      month: 'flex w-full flex-col',
      month_caption: 'sr-only',
      week: 'mt-1 flex w-full',
      weekday: 'text-muted-foreground flex-1 text-xs font-medium select-none',
      today: cn(
        'text-primary rounded-lg font-semibold',
        '[&>button]:ring-primary/40 [&>button]:ring-1 [&>button]:ring-inset'
      ),
    },
  } as const;

  return (
    <div className={PANEL_WIDTH}>
      <PanelHeader
        title={format(month, 'MMMM yyyy')}
        titleHint="choose a month or year"
        onTitle={() => setPickingMonth(true)}
        unit="month"
        canGoBack={!first || monthStart > first}
        canGoOn={!last || nextStart <= last}
        onMove={(d) =>
          setMonth(new Date(month.getFullYear(), month.getMonth() + d, 1))
        }
      />
      {range ? (
        <Calendar
          {...shared}
          mode="range"
          selected={{ from: selected.from, to: selected.to }}
          onSelect={(_, day) => onPick(day)}
        />
      ) : (
        <Calendar
          {...shared}
          mode="single"
          selected={selected.from}
          onSelect={(_, day) => onPick(day)}
        />
      )}
    </div>
  );
}
