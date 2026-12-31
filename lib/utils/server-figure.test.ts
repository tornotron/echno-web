import { describe, expect, test } from 'bun:test';
import { figureText } from './server-figure';

describe('figureText', () => {
  test('prints the number the server counted', () => {
    expect(figureText(42, false)).toBe('42');
    expect(figureText(0, false)).toBe('0');
  });

  test('a failed read is a dash, never a zero', () => {
    expect(figureText(undefined, true)).toBe('—');
    expect(figureText(5, true)).toBe('—');
  });

  test('a figure the caller may not see is a dash', () => {
    expect(figureText(null, false)).toBe('—');
  });

  test('a figure still loading is an ellipsis', () => {
    expect(figureText(undefined, false)).toBe('…');
  });

  test('uses the given format', () => {
    expect(figureText(1_500_000, false, (n) => `${n / 1_000_000}M`)).toBe(
      '1.5M'
    );
  });
});
