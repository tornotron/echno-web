import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import {
  formatDate,
  formatDateTime,
  formatInr,
  formatPercent,
  formatQty,
  parseAmountInput,
} from './format';

describe('billing number formats', () => {
  test('rupees use Indian digit grouping and two places', () => {
    expect(formatInr(4_250_000)).toBe('₹42,50,000.00');
    expect(formatInr(2_199_933.74)).toBe('₹21,99,933.74');
    expect(formatInr(0)).toBe('₹0.00');
    expect(formatInr(undefined)).toBe('-');
    expect(formatInr(Number.NaN)).toBe('-');
  });

  test('quantities keep up to three places and percents up to two', () => {
    expect(formatQty(120.255)).toBe('120.255');
    expect(formatQty(5000)).toBe('5,000');
    expect(formatPercent(78.4)).toBe('78.4%');
    expect(formatPercent(undefined)).toBe('-');
  });

  test('typed amounts: blank is null, junk and negatives are invalid, commas are fine', () => {
    expect(parseAmountInput('  ')).toBeNull();
    expect(parseAmountInput('1,20,000.5')).toBe(120_000.5);
    expect(parseAmountInput('-3')).toBeUndefined();
    expect(parseAmountInput('abc')).toBeUndefined();
    expect(parseAmountInput('0')).toBe(0);
  });
});

describe('billing timestamps', () => {
  const originalTimeZone = process.env.TZ;

  beforeAll(() => {
    process.env.TZ = 'Asia/Kolkata';
  });

  afterAll(() => {
    if (originalTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimeZone;
  });

  test('a server timestamp is UTC and shows in the browser zone', () => {
    // 20:00 UTC on the 18th is 01:30 on the 19th in India.
    expect(formatDateTime('2026-09-18T20:00:00')).toBe(
      formatDateTime('2026-09-18T20:00:00Z')
    );
    expect(formatDateTime('2026-09-18T20:00:00.123456')).toMatch(
      /19 Sept? 2026, 0?1:30\s?am/i
    );
    expect(formatDate('2026-09-18T20:00:00')).toMatch(/19 Sept? 2026/);
  });

  test('a calendar date stays on its own day', () => {
    expect(formatDate('2026-09-18')).toMatch(/18 Sept? 2026/);
  });

  test('missing or unreadable values', () => {
    expect(formatDateTime(undefined)).toBe('-');
    expect(formatDateTime('soon')).toBe('soon');
    expect(formatDate(null)).toBe('-');
  });
});
