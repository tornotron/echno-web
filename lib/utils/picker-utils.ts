/**
 * Reading and writing the strings the date and time pickers hold.
 *
 * A picker's value is the string a native date or time input would hold:
 * `yyyy-MM-dd`, `HH:mm`, `yyyy-MM-ddTHH:mm` or `yyyy-MM`. Everything here works
 * on local calendar parts. Nothing goes through UTC, which would move the day.
 */
import { format } from 'date-fns';

const pad = (value: number, width = 2) => String(value).padStart(width, '0');

/** Years a typed date may name; outside them it is a slip of the keys. */
const FIRST_YEAR = 1900;
const LAST_YEAR = 2199;

const MONTHS = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
];

/** Reads `27` as 2027. */
const fullYear = (digits: string) =>
  digits.length === 2 ? 2000 + Number(digits) : Number(digits);

/** Joins parts into `yyyy-MM-dd`, or undefined for a day that does not exist. */
function isoFromParts(
  year: number,
  month: number,
  day: number
): string | undefined {
  if (year < FIRST_YEAR || year > LAST_YEAR) return undefined;
  const date = new Date(year, month - 1, day);
  if (date.getMonth() !== month - 1 || date.getDate() !== day) return undefined;
  return toIsoDate(date);
}

/** A local calendar day as `yyyy-MM-dd`. */
export function toIsoDate(date: Date): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** `yyyy-MM-dd` (or the day of a longer ISO text) as local midnight. */
export function fromIsoDate(value: string | undefined): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? '');
  if (!match) return undefined;
  const date = new Date(+match[1], +match[2] - 1, +match[3]);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** `2027-01-01` as `01 Jan 2027`; empty for no date. */
export function displayDate(value: string | undefined): string {
  const date = fromIsoDate(value);
  return date ? format(date, 'dd MMM yyyy') : '';
}

/**
 * Reads a date typed by hand, day first: `1/1/2027`, `01-01-2027`,
 * `1 Jan 2027`, `Jan 1, 2027`, `01012027` or `2027-01-01`.
 *
 * @param text - What was typed.
 * @param shortYear - Also read a two-digit year. Off while typing, because
 *   `1/1/20` is then half of `1/1/2027`.
 * @returns `yyyy-MM-dd`, or undefined when it is not a whole, real date.
 */
export function parseTypedDate(
  text: string,
  shortYear = false
): string | undefined {
  const clean = text
    .trim()
    .toLowerCase()
    .replaceAll(/[,\s]+/g, ' ');
  const iso = /^(\d{4})[-/. ](\d{1,2})[-/. ](\d{1,2})$/.exec(clean);
  if (iso) return isoFromParts(+iso[1], +iso[2], +iso[3]);

  const year = shortYear ? String.raw`(\d{4}|\d{2})` : String.raw`(\d{4})`;

  const numeric =
    new RegExp(String.raw`^(\d{1,2})[-/. ](\d{1,2})[-/. ]${year}$`).exec(
      clean
    ) ?? new RegExp(String.raw`^(\d{2})(\d{2})${year}$`).exec(clean);
  if (numeric) {
    return isoFromParts(fullYear(numeric[3]), +numeric[2], +numeric[1]);
  }

  const dayFirst = new RegExp(
    String.raw`^(\d{1,2})[-/. ]?([a-z]{3,9})[-/. ]?${year}$`
  ).exec(clean);
  const monthFirst = new RegExp(
    String.raw`^([a-z]{3,9})[-/. ]?(\d{1,2})[-/. ]${year}$`
  ).exec(clean);
  const named = dayFirst
    ? { day: dayFirst[1], month: dayFirst[2], year: dayFirst[3] }
    : monthFirst && {
        day: monthFirst[2],
        month: monthFirst[1],
        year: monthFirst[3],
      };
  if (!named) return undefined;
  const month = MONTHS.indexOf(named.month.slice(0, 3)) + 1;
  return month === 0
    ? undefined
    : isoFromParts(fullYear(named.year), month, +named.day);
}

/** `14:05` as `02:05 PM`; empty for no time. */
export function displayTime(value: string | undefined): string {
  const time = splitTime(value);
  if (!time) return '';
  return `${pad(time.hour % 12 || 12)}:${pad(time.minute)} ${time.hour < 12 ? 'AM' : 'PM'}`;
}

/** The hour and minute of `HH:mm`, with or without seconds after it. */
export function splitTime(
  value: string | undefined
): { hour: number; minute: number } | undefined {
  const match = /^([01]\d|2[0-3]):([0-5]\d)/.exec(value ?? '');
  return match ? { hour: +match[1], minute: +match[2] } : undefined;
}

/** An hour and minute as `HH:mm`. */
export function joinTime(hour: number, minute: number): string {
  return `${pad(hour)}:${pad(minute)}`;
}

/**
 * Reads a time typed by hand: `14:05`, `1405`, `2:05 pm`, `2.05pm` or, once
 * finished, `9` and `9 am`.
 *
 * @param text - What was typed.
 * @param finished - Also read an hour on its own. Off while typing, because
 *   `1` is then half of `14:05`.
 * @returns `HH:mm`, or undefined when it is not a whole, real time.
 */
export function parseTypedTime(
  text: string,
  finished = false
): string | undefined {
  const match = /^(\d{1,2})(?:[:. ]?([0-5]\d))?\s*(?:([ap])\.?m?\.?)?$/.exec(
    text.trim().toLowerCase()
  );
  if (!match) return undefined;
  const [, hourText, minuteText, half] = match;
  if (minuteText === undefined && !half && !finished) return undefined;
  let hour = Number(hourText);
  if (half) {
    if (hour < 1 || hour > 12) return undefined;
    hour = (hour % 12) + (half === 'p' ? 12 : 0);
  }
  return hour > 23 ? undefined : joinTime(hour, Number(minuteText ?? 0));
}

/** `2027-01-01T14:05` as `01 Jan 2027, 02:05 PM`; empty for no value. */
export function displayDateTime(value: string | undefined): string {
  const date = displayDate(value);
  const time = displayTime(value?.split('T')[1]);
  return date && time ? `${date}, ${time}` : date;
}

/** Reads a typed date followed by a typed time. */
export function parseTypedDateTime(
  text: string,
  finished = false
): string | undefined {
  const clean = text.trim();
  // The time is the last part that reads as one, so try the longest first.
  for (const match of clean.matchAll(/[\s,T]+/gi)) {
    const date = parseTypedDate(clean.slice(0, match.index), finished);
    const time = parseTypedTime(
      clean.slice(match.index + match[0].length),
      finished
    );
    if (date && time) return `${date}T${time}`;
  }
  return undefined;
}

/** `2027-01` as `Jan 2027`; empty for no month. */
export function displayMonth(value: string | undefined): string {
  return value && /^\d{4}-\d{2}$/.test(value)
    ? displayDate(`${value}-01`).slice(3)
    : '';
}

/** Reads `Jan 2027`, `1/2027`, `01-2027` or `2027-01`. */
export function parseTypedMonth(text: string): string | undefined {
  const clean = text.trim();
  const iso = /^(\d{4})[-/. ](\d{1,2})$/.exec(clean);
  return parseTypedDate(iso ? `${iso[1]}-${iso[2]}-1` : `1 ${clean}`)?.slice(
    0,
    7
  );
}

/** Whether an ISO date, time or month lies inside optional bounds. */
export function withinBounds(
  value: string,
  min: string | undefined,
  max: string | undefined
): boolean {
  return !(min && value < min) && !(max && value > max);
}

/** A date range as the two strings a From and To pair hold. */
export interface DateRangeValue {
  from: string;
  to: string;
}

/** The ready-made ranges a range picker offers, for the given day. */
export function rangePresets(
  today: Date
): { label: string; range: DateRangeValue }[] {
  const year = today.getFullYear();
  const month = today.getMonth();
  const to = toIsoDate(today);
  // The financial year runs from April to March.
  const fyStart = month >= 3 ? year : year - 1;
  return [
    { label: 'Today', range: { from: to, to } },
    {
      label: 'Last 7 days',
      range: {
        from: toIsoDate(new Date(year, month, today.getDate() - 6)),
        to,
      },
    },
    {
      label: 'This month',
      range: { from: toIsoDate(new Date(year, month, 1)), to },
    },
    {
      label: 'Last month',
      range: {
        from: toIsoDate(new Date(year, month - 1, 1)),
        to: toIsoDate(new Date(year, month, 0)),
      },
    },
    {
      label: 'This financial year',
      range: { from: toIsoDate(new Date(fyStart, 3, 1)), to },
    },
  ];
}
