import { describe, expect, test } from 'bun:test';
import { ProjectStatus } from '@tornotron/echno-core/project/types';
import { scheduleNote, timeUsedPercent } from './project-schedule';

const now = new Date(2027, 0, 11);
const at = (startDate?: Date, endDate?: Date, status = ProjectStatus.open) => ({
  status,
  startDate,
  endDate,
});

describe('project schedule', () => {
  test('a running project says how much time is used and left', () => {
    const p = at(new Date(2027, 0, 1), new Date(2027, 0, 21));
    expect(timeUsedPercent(p, now)).toBe(50);
    expect(scheduleNote(p, now)).toEqual({ text: '10 days left', late: false });
  });

  test('a project past its end date is overdue', () => {
    const p = at(new Date(2026, 0, 1), new Date(2027, 0, 10));
    expect(timeUsedPercent(p, now)).toBe(100);
    expect(scheduleNote(p, now)).toEqual({ text: '1 day overdue', late: true });
  });

  test('a project yet to begin counts down and has used no time', () => {
    const p = at(new Date(2027, 0, 12), new Date(2027, 5, 1));
    expect(timeUsedPercent(p, now)).toBeNull();
    expect(scheduleNote(p, now)?.text).toBe('Starts in 1 day');
  });

  test('a finished project is never late, and missing dates say nothing', () => {
    const done = at(
      new Date(2026, 0, 1),
      new Date(2026, 5, 1),
      ProjectStatus.completed
    );
    expect(timeUsedPercent(done, now)).toBeNull();
    expect(scheduleNote(done, now)).toBeNull();
    expect(scheduleNote(at(), now)).toBeNull();
    expect(timeUsedPercent(at(), now)).toBeNull();
  });
});
