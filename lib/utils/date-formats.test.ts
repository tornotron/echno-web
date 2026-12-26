import {
  afterEach,
  beforeEach,
  describe,
  expect,
  setSystemTime,
  test,
} from 'bun:test';

import {
  calculateAge,
  formatDate,
  formatDateHyphen,
  formatDateMedium,
  formatDateShort,
  formatDateSlash,
  formatDateTimeHyphen,
  formatDateTimeSlash,
  isFuture,
  isPast,
  isToday,
  toLocalDateInputValue,
  todayForDateInput,
} from './date-utils';

// Built from local parts, so the expectations hold in any time zone.
const when = new Date(2026, 2, 5, 14, 7);

describe('date formats', () => {
  // A mid-month, mid-day clock: no leap day and no midnight to cross.
  beforeEach(() => {
    setSystemTime(new Date(2026, 5, 15, 12, 0));
  });
  afterEach(() => {
    setSystemTime();
  });

  test.each([
    ['formatDate', formatDate, 'March 5, 2026'],
    ['formatDateShort', formatDateShort, 'Mar 5, 2026'],
    ['formatDateMedium', formatDateMedium, '05 Mar 2026'],
    ['formatDateHyphen', formatDateHyphen, '05-03-2026'],
    ['formatDateSlash', formatDateSlash, '05/03/2026'],
    ['formatDateTimeHyphen', formatDateTimeHyphen, '05-03-2026 14:07'],
    ['formatDateTimeSlash', formatDateTimeSlash, '05/03/2026 14:07'],
  ])('%s', (_name, format, expected) => {
    expect(format(when)).toBe(expected);
    expect(format(undefined)).toBe('Not specified');
    expect(format('not a date', '-')).toBe('-');
  });

  test('a date input value keeps the local day, late at night too', () => {
    expect(toLocalDateInputValue(new Date(2026, 0, 1, 0, 5))).toBe(
      '2026-01-01'
    );
    expect(toLocalDateInputValue(new Date(2026, 11, 31, 23, 55))).toBe(
      '2026-12-31'
    );
    expect(todayForDateInput()).toBe(toLocalDateInputValue(new Date()));
  });

  test('past, future and today', () => {
    const past = new Date(2000, 0, 1);
    const future = new Date(2999, 0, 1);
    expect([isPast(past), isPast(future), isPast(undefined)]).toEqual([
      true,
      false,
      false,
    ]);
    expect([isFuture(future), isFuture(past), isFuture('x')]).toEqual([
      true,
      false,
      false,
    ]);
    expect([isToday(new Date()), isToday(past), isToday(undefined)]).toEqual([
      true,
      false,
      false,
    ]);
  });

  test('age counts whole years and is never negative', () => {
    const today = new Date();
    const tenAgo = new Date(
      today.getFullYear() - 10,
      today.getMonth(),
      today.getDate()
    );
    expect(calculateAge(tenAgo)).toBe(10);
    expect(calculateAge(new Date(2999, 0, 1))).toBeNull();
    expect(calculateAge(undefined)).toBeNull();
  });
});
