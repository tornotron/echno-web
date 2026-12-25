import { describe, expect, test } from 'bun:test';
import { formatPercent, wholePercent } from './progress-format';

describe('wholePercent', () => {
  test('rounds to the nearest whole number', () => {
    expect(wholePercent(33.3333)).toBe(33);
    expect(wholePercent(66.6667)).toBe(67);
    expect(wholePercent(12.5)).toBe(13);
    expect(wholePercent(100)).toBe(100);
  });

  test('treats missing or non-finite values as zero', () => {
    expect(wholePercent(undefined)).toBe(0);
    expect(wholePercent(null)).toBe(0);
    expect(wholePercent(Number.NaN)).toBe(0);
  });
});

describe('formatPercent', () => {
  test('formats numbers as whole percentages', () => {
    expect(formatPercent(42.857)).toBe('43%');
  });

  test('passes non-numbers through', () => {
    expect(formatPercent('n/a')).toBe('n/a%');
  });
});
