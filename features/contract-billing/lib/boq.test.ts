import { describe, expect, test } from 'bun:test';
import type { WbsActivity } from '@tornotron/echno-core/wbs/types';
import { boqActivityOptions, parsePosition } from './boq';

function activity(
  id: number,
  wbsCode: string,
  title: string,
  isLeaf: boolean
): WbsActivity {
  return { id, wbsCode, title, isLeaf } as WbsActivity;
}

const SCHEDULE = [
  activity(1, '1', 'Foundation Works', false),
  activity(2, '1.1', 'Footings', true),
  activity(3, '1.2', 'Column casting', true),
];

describe('boqActivityOptions', () => {
  test('offers the leaf activities in schedule order', () => {
    expect(boqActivityOptions(SCHEDULE)).toEqual([
      { id: 2, label: '1.1 Footings' },
      { id: 3, label: '1.2 Column casting' },
    ]);
  });

  test('keeps a linked parent activity as the first choice', () => {
    expect(boqActivityOptions(SCHEDULE, 1, '1').map((o) => o.id)).toEqual([
      1, 2, 3,
    ]);
    expect(boqActivityOptions(SCHEDULE, 1, '1')[0]?.label).toBe(
      '1 Foundation Works'
    );
  });

  test('keeps a linked activity the schedule did not return, by its code', () => {
    expect(boqActivityOptions([], 9, '4.2')).toEqual([{ id: 9, label: '4.2' }]);
    expect(boqActivityOptions([], 9)).toEqual([{ id: 9, label: 'Activity 9' }]);
  });

  test('does not repeat a linked leaf', () => {
    expect(boqActivityOptions(SCHEDULE, 3, '1.2')).toHaveLength(2);
  });
});

describe('parsePosition', () => {
  test('empty leaves the position to the server', () => {
    expect(parsePosition('')).toBeUndefined();
    expect(parsePosition('  ')).toBeUndefined();
  });

  test('reads a whole number', () => {
    expect(parsePosition('0')).toBe(0);
    expect(parsePosition(' 12 ')).toBe(12);
  });

  test('refuses anything else', () => {
    for (const bad of ['-1', '1.5', 'abc', '123456']) {
      expect(parsePosition(bad)).toBeNull();
    }
  });
});
