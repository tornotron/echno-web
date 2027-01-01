import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import {
  displayDate,
  displayDateTime,
  displayMonth,
  displayTime,
  fromIsoDate,
  parseTypedDate,
  parseTypedDateTime,
  parseTypedMonth,
  parseTypedTime,
  rangePresets,
  toIsoDate,
  withinBounds,
} from './picker-utils';

const zone = process.env.TZ;
beforeAll(() => {
  process.env.TZ = 'Asia/Kolkata';
});
afterAll(() => {
  process.env.TZ = zone;
});

test('a day survives the round trip on both sides of UTC', () => {
  for (const tz of ['Asia/Kolkata', 'America/Los_Angeles']) {
    process.env.TZ = tz;
    expect(toIsoDate(fromIsoDate('2027-01-01')!)).toBe('2027-01-01');
  }
  process.env.TZ = 'Asia/Kolkata';
});

describe('typed dates', () => {
  test('are read day first, in the usual shapes', () => {
    for (const text of [
      '1/2/2027',
      '01-02-2027',
      '1.2.2027',
      '01022027',
      '1 Feb 2027',
      '01 february 2027',
      'Feb 1, 2027',
      '2027-02-01',
    ]) {
      expect(parseTypedDate(text)).toBe('2027-02-01');
    }
  });

  test('wait for the whole year while typing', () => {
    expect(parseTypedDate('1/2/20')).toBeUndefined();
    expect(parseTypedDate('1/2/27', true)).toBe('2027-02-01');
  });

  test('refuse days that do not exist', () => {
    expect(parseTypedDate('31/02/2027')).toBeUndefined();
    expect(parseTypedDate('1/13/2027')).toBeUndefined();
    expect(parseTypedDate('soon')).toBeUndefined();
  });
});

test('typed times', () => {
  expect(parseTypedTime('14:05')).toBe('14:05');
  expect(parseTypedTime('1405')).toBe('14:05');
  expect(parseTypedTime('2:05 pm')).toBe('14:05');
  expect(parseTypedTime('12:00 AM')).toBe('00:00');
  expect(parseTypedTime('12 pm')).toBe('12:00');
  expect(parseTypedTime('9')).toBeUndefined();
  expect(parseTypedTime('9', true)).toBe('09:00');
  expect(parseTypedTime('25:00')).toBeUndefined();
  expect(parseTypedTime('13:00 pm')).toBeUndefined();
});

test('what is shown can be typed back', () => {
  expect(displayDate('2027-01-01')).toBe('01 Jan 2027');
  expect(displayTime('00:30')).toBe('12:30 AM');
  expect(displayTime('14:05:00')).toBe('02:05 PM');
  expect(displayMonth('2027-01')).toBe('Jan 2027');
  const text = displayDateTime('2027-01-01T14:05');
  expect(text).toBe('01 Jan 2027, 02:05 PM');
  expect(parseTypedDateTime(text)).toBe('2027-01-01T14:05');
  expect(parseTypedDateTime('2027-01-01T14:05')).toBe('2027-01-01T14:05');
  expect(parseTypedMonth('Jan 2027')).toBe('2027-01');
  expect(parseTypedMonth('2027-01')).toBe('2027-01');
  expect(displayDate('')).toBe('');
});

test('bounds include their own day', () => {
  expect(withinBounds('2027-01-01', '2027-01-01', '2027-01-01')).toBe(true);
  expect(withinBounds('2026-12-31', '2027-01-01', undefined)).toBe(false);
});

test('the financial year preset starts in April', () => {
  const financialYear = (day: Date) =>
    rangePresets(day).find((p) => p.label === 'This financial year')!.range;
  expect(financialYear(new Date(2027, 0, 1))).toEqual({
    from: '2026-04-01',
    to: '2027-01-01',
  });
  expect(financialYear(new Date(2027, 3, 1)).from).toBe('2027-04-01');
});
