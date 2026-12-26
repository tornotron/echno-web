/**
 * A date field or a "today" default read through `toISOString()` shows the
 * previous day in India before 05:30. These pin the local reading at 02:00 IST,
 * and keep the UTC reading from coming back.
 */
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  setSystemTime,
  test,
} from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';

import {
  formatDateForInput,
  parseUTCDate,
  todayForDateInput,
} from '@/lib/utils/date-utils';

const originalTimeZone = process.env.TZ;

beforeAll(() => {
  process.env.TZ = 'Asia/Kolkata';
  // 02:00 on 11 March 2026 in India, still 10 March in UTC.
  setSystemTime(new Date('2026-03-10T20:30:00Z'));
});

afterAll(() => {
  setSystemTime();
  process.env.TZ = originalTimeZone;
});

describe('calendar dates at 02:00 IST', () => {
  test('a "today" default is the local day', () => {
    expect(todayForDateInput()).toBe('2026-03-11');
  });

  test('a saved calendar date at local midnight keeps its day', () => {
    expect(formatDateForInput('2026-03-11T00:00:00')).toBe('2026-03-11');
    expect(formatDateForInput(new Date(2026, 2, 11))).toBe('2026-03-11');
    expect(formatDateForInput('2026-03-11')).toBe('2026-03-11');
  });

  test('a UTC server timestamp is shown on the local day', () => {
    const raised = parseUTCDate('2026-03-10T20:30:00') ?? undefined;
    expect(formatDateForInput(raised)).toBe('2026-03-11');
  });
});

test('no screen cuts a calendar date out of a UTC timestamp', () => {
  const utcDay =
    /toISOString\(\)\s*(\.split\(['"]T['"]\)|\.(slice|substring)\(0,\s*10\))|createdAt\??\.slice\(0,\s*10\)/;
  const offenders = [
    ...new Glob('{app,features,services,hooks}/**/*.{ts,tsx}').scanSync('.'),
  ].filter(
    (file) =>
      !file.includes('.test.') && utcDay.test(readFileSync(file, 'utf8'))
  );
  expect(offenders).toEqual([]);
});
