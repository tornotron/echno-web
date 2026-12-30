import { afterEach, describe, expect, setSystemTime, test } from 'bun:test';
import { TaskStatus } from '@tornotron/echno-core/task/types';
import type { Project } from '@tornotron/echno-core/project/types';
import { generateSCurveData } from './s-curve-tab';

const project = {
  startDate: new Date('2026-05-01T00:00:00'),
  endDate: new Date('2026-08-01T00:00:00'),
  tasks: [
    {
      status: TaskStatus.completed,
      progress: 0,
      startDate: new Date('2026-05-01T00:00:00'),
      endDate: new Date('2026-08-01T00:00:00'),
    },
  ],
} as unknown as Project;

afterEach(() => {
  setSystemTime();
});

describe('generateSCurveData', () => {
  test('a task Completed at 0% progress does not forecast below Actual', () => {
    setSystemTime(new Date('2026-06-01T00:00:00'));

    const points = generateSCurveData(project);

    expect(points.find((p) => p.date === 'Jun 26')).toMatchObject({
      actual: 100,
      forecast: 100,
    });
    expect(points.find((p) => p.date === 'Jul 26')?.forecast).toBe(100);
  });
});
