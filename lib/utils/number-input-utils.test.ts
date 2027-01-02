import { describe, expect, test } from 'bun:test';
import type { KeyboardEvent } from 'react';
import {
  blockNonNumericKeys,
  cleanPastedNumber,
  numberFieldDisplay,
  stepNumber,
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

describe('stepNumber', () => {
  test('rounds to the decimals in play', () => {
    expect(stepNumber('0.2', 1, { step: 0.1 })).toBe('0.3');
    expect(stepNumber('1.25', 1, { step: '0.5' })).toBe('1.75');
  });

  test('an empty field starts from 0 inside the bounds', () => {
    expect(stepNumber('', 1, {})).toBe('1');
    expect(stepNumber('', 1, { min: 50 })).toBe('50');
    expect(stepNumber('', -1, { min: 0 })).toBe('0');
  });

  test('step="any" moves by one', () => {
    expect(stepNumber('19.076', 1, { step: 'any' })).toBe('20.076');
  });

  test('a value past a bound is not pulled the other way', () => {
    expect(stepNumber('120', 1, { max: 100 })).toBe('120');
    expect(stepNumber('120', -1, { max: 100 })).toBe('100');
  });
});

describe('cleanPastedNumber', () => {
  test('reads grouped amounts and units', () => {
    expect(cleanPastedNumber('₹1,23,456.50')).toBe('123456.50');
    expect(cleanPastedNumber('Rs. 500')).toBe('500');
    expect(cleanPastedNumber(' 18 %')).toBe('18');
  });

  test('a sign needs a signed field, and words are refused', () => {
    expect(cleanPastedNumber('-5')).toBeUndefined();
    expect(cleanPastedNumber('-5', true)).toBe('-5');
    expect(cleanPastedNumber('12 bags')).toBeUndefined();
  });
});
