import { describe, expect, test } from 'bun:test';

import { parseReceipt } from './receipts-service';

describe('receipt amount', () => {
  test('keeps a real zero', () => {
    expect(parseReceipt({ id: 1, amount: '0' }).amount).toBe(0);
  });

  test.each([[undefined], [null], [''], ['abc']])('refuses %p', (amount) => {
    expect(() => parseReceipt({ id: 1, amount })).toThrow('amount');
  });
});
