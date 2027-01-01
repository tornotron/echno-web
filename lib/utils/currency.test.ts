import { describe, expect, test } from 'bun:test';
import { currencySymbol, formatRupeesShort } from './currency';

describe('formatRupeesShort', () => {
  test('is in full below a lakh', () => {
    expect(formatRupeesShort(0)).toBe('₹0');
    expect(formatRupeesShort(99_999)).toBe('₹99,999');
  });

  test('uses lakhs, then crores, never millions', () => {
    expect(formatRupeesShort(100_000)).toBe('₹1L');
    expect(formatRupeesShort(620_000)).toBe('₹6.2L');
    expect(formatRupeesShort(46_450_000)).toBe('₹4.65Cr');
    expect(formatRupeesShort(70_100_000)).toBe('₹7.01Cr');
  });

  test('rounding up to a crore reads as a crore', () => {
    expect(formatRupeesShort(9_999_999)).toBe('₹1Cr');
  });

  test('keeps the sign, and never prints a missing amount as zero', () => {
    expect(formatRupeesShort(-250_000)).toBe('-₹2.5L');
    expect(formatRupeesShort(undefined)).toBe('—');
    expect(formatRupeesShort(Number.NaN)).toBe('—');
  });
});

test('currencySymbol follows the chosen currency', () => {
  expect(currencySymbol('INR')).toBe('₹');
  expect(currencySymbol('USD')).toBe('$');
  expect(currencySymbol('')).toBe('₹');
  expect(currencySymbol('not a code')).toBe('not a code');
});
