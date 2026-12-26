import { describe, expect, test } from 'bun:test';

import { optionalAmount, requiredAmount } from './money-utils';

describe('requiredAmount', () => {
  test('keeps a real zero and reads a numeric string', () => {
    expect(requiredAmount(0, 'amount')).toBe(0);
    expect(requiredAmount('1500.50', 'amount')).toBe(1500.5);
  });

  test.each([[undefined], [null], [''], [' '], ['abc'], [true], [Infinity]])(
    'refuses %p',
    (value) => {
      expect(() => requiredAmount(value, 'amount')).toThrow('amount');
    }
  );
});

describe('optionalAmount', () => {
  test('reads null and undefined as not recorded, never 0', () => {
    expect(optionalAmount(null, 'x')).toBeUndefined();
    expect(optionalAmount(undefined, 'x')).toBeUndefined();
    expect(optionalAmount(0, 'x')).toBe(0);
  });

  test('refuses a value that is present but unreadable', () => {
    expect(() => optionalAmount('abc', 'x')).toThrow('x');
    expect(() => optionalAmount('', 'x')).toThrow('x');
  });
});
