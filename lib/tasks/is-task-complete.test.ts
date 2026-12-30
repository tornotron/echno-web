import { describe, expect, test } from 'bun:test';
import { TaskStatus } from '@tornotron/echno-core/task/types';
import { isOpenTaskWithStatus, isTaskComplete } from './is-task-complete';

describe('isTaskComplete', () => {
  test('a task marked Completed is complete at any progress', () => {
    expect(isTaskComplete({ status: TaskStatus.completed, progress: 40 })).toBe(
      true
    );
  });

  test('a task at 100% is complete whatever its status says', () => {
    for (const status of Object.values(TaskStatus)) {
      expect(isTaskComplete({ status, progress: 100 })).toBe(true);
    }
  });

  test('a task short of 100% and not marked Completed is open', () => {
    expect(isTaskComplete({ status: TaskStatus.onGoing, progress: 99 })).toBe(
      false
    );
  });
});

describe('isOpenTaskWithStatus', () => {
  test('leaves a finished task out of its status count', () => {
    const atHundred = { status: TaskStatus.onGoing, progress: 100 };
    const halfway = { status: TaskStatus.onGoing, progress: 50 };

    expect(isOpenTaskWithStatus(atHundred, TaskStatus.onGoing)).toBe(false);
    expect(isOpenTaskWithStatus(halfway, TaskStatus.onGoing)).toBe(true);
  });
});
