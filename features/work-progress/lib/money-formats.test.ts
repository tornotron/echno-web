import { describe, expect, test } from 'bun:test';

import { formatInr } from './money';
import { formatRupees } from '@/lib/utils/currency';

// Intl separates the symbol with a narrow or no-break space on some runtimes.
const plain = (text: string) => text.replaceAll(/\s/g, '');

describe('rupee formats', () => {
  test.each([
    // amount, whole rupees, with paise
    [0, '₹0', '₹0.00'],
    [1234.5, '₹1,235', '₹1,234.50'],
    [12_345_678.25, '₹1,23,45,678', '₹1,23,45,678.25'],
    [-500, '-₹500', '-₹500.00'],
  ])('%p', (amount, rupees, inr) => {
    expect(plain(formatRupees(amount))).toBe(rupees);
    expect(plain(formatInr(amount))).toBe(inr);
  });

  test.each([null, undefined, Number.NaN, Number.POSITIVE_INFINITY])(
    'a missing amount (%p) is blank, never zero',
    (amount) => {
      expect(formatRupees(amount)).toBe('');
      expect(formatInr(amount)).toBe('');
    }
  );
});
