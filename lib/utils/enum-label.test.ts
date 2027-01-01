import { expect, test } from 'bun:test';
import { enumLabel } from './enum-label';

test('codes read as words, and words are left alone', () => {
  expect(enumLabel('BANK_TRANSFER')).toBe('Bank transfer');
  expect(enumLabel('bank_transfer')).toBe('Bank transfer');
  expect(enumLabel('UPI')).toBe('UPI');
  expect(enumLabel('cash')).toBe('Cash');
  expect(enumLabel('Paid by Ravi')).toBe('Paid by Ravi');
});
