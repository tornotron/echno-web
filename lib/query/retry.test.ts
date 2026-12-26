import { describe, expect, test } from 'bun:test';

import { ApiError } from '@/lib/api/api-client';
import { mergePreservingNested } from './cache-merge';
import { shouldRetry } from './retry';

describe('which failures are retried', () => {
  test.each([
    [401, false],
    [403, false],
    [404, false],
    [400, false],
    [409, false],
    [422, false],
    [429, true],
    [500, true],
    [503, true],
    [0, true],
  ])('status %p', (status, retried) => {
    expect(shouldRetry(0, new ApiError('x', status))).toBe(retried);
  });

  test('an unknown error is retried, at most three times', () => {
    expect(shouldRetry(2, new Error('x'))).toBe(true);
    expect(shouldRetry(3, new Error('x'))).toBe(false);
  });
});

test('a partial reply does not blank the nested data already cached', () => {
  type Row = { id: number; name: string; lines?: number[] | null };
  const cached: Row = { id: 1, name: 'a', lines: [1] };
  expect(
    mergePreservingNested<Row>(cached, { name: 'b', lines: null }, ['lines'])
  ).toEqual({
    id: 1,
    name: 'b',
    lines: [1],
  });
  expect(
    mergePreservingNested<Row>(cached, { lines: [2] }, ['lines']).lines
  ).toEqual([2]);
});
