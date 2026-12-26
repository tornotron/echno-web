import { describe, expect, test } from 'bun:test';

import { parseReceipt } from './receipts-service';

describe('receipt amount', () => {
  test('keeps a real zero', () => {
    expect(parseReceipt({ id: 1, amount: '0' }).amount).toBe(0);
  });

  test.each([[undefined], [null]])(
    'reads %p as absent, as ReceiptDto.amount is nullable',
    (amount) => {
      expect(parseReceipt({ id: 1, amount }).amount).toBeUndefined();
    }
  );

  test.each([[''], ['abc']])('refuses %p', (amount) => {
    expect(() => parseReceipt({ id: 1, amount })).toThrow('amount');
  });
});
