import { describe, expect, test } from 'bun:test';
import type { KeyboardEvent } from 'react';
import {
  blockNonNumericKeys,
  numberFieldDisplay,
  stripLeadingZeros,
} from './number-input-utils';

/** Builds a minimal KeyboardEvent stub that records preventDefault calls. */
function keyEvent(key: string) {
  let prevented = false;
  const event = {
    key,
    preventDefault: () => {
      prevented = true;
    },
  } as unknown as KeyboardEvent<HTMLInputElement>;
  return { event, wasPrevented: () => prevented };
}

describe('blockNonNumericKeys', () => {
  test('prevents the exponent and sign keys', () => {
    for (const key of ['e', 'E', '+', '-']) {
      const { event, wasPrevented } = keyEvent(key);
      blockNonNumericKeys(event);
      expect(wasPrevented()).toBe(true);
    }
  });

  test('allows digit keys', () => {
    for (const key of ['0', '1', '5', '9']) {
      const { event, wasPrevented } = keyEvent(key);
      blockNonNumericKeys(event);
      expect(wasPrevented()).toBe(false);
    }
  });

  test('allows the decimal point so decimals still work', () => {
    const { event, wasPrevented } = keyEvent('.');
    blockNonNumericKeys(event);
    expect(wasPrevented()).toBe(false);
  });

  test('leaves editing and navigation keys untouched', () => {
    for (const key of [
      'Backspace',
      'Delete',
      'Tab',
      'ArrowLeft',
      'ArrowRight',
      'Enter',
    ]) {
      const { event, wasPrevented } = keyEvent(key);
      blockNonNumericKeys(event);
      expect(wasPrevented()).toBe(false);
    }
  });
});

describe('stripLeadingZeros', () => {
  test('drops zeros in front of a digit', () => {
    expect(stripLeadingZeros('05')).toBe('5');
    expect(stripLeadingZeros('0050')).toBe('50');
    expect(stripLeadingZeros('-05')).toBe('-5');
  });

  test('keeps a lone zero and the zero before a decimal point', () => {
    expect(stripLeadingZeros('0')).toBe('0');
    expect(stripLeadingZeros('0.5')).toBe('0.5');
    expect(stripLeadingZeros('00.5')).toBe('0.5');
    expect(stripLeadingZeros('')).toBe('');
  });
});

describe('numberFieldDisplay', () => {
  test('an emptied field stays empty while the form holds 0', () => {
    expect(numberFieldDisplay(0, '')).toBe('');
    expect(numberFieldDisplay(Number.NaN, '')).toBe('');
  });

  test('what was typed is shown while it means the stored number', () => {
    expect(numberFieldDisplay(2.5, '2.50')).toBe('2.50');
    expect(numberFieldDisplay(12, '12')).toBe('12');
  });

  test('a value set from elsewhere wins over a stale draft', () => {
    expect(numberFieldDisplay(40, '12')).toBe('40');
    expect(numberFieldDisplay(7, '')).toBe('7');
    expect(numberFieldDisplay(0, undefined)).toBe('0');
  });
});
