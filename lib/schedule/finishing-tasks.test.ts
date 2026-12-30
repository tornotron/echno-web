import { describe, expect, test } from 'bun:test';
import { TaskStatus, type Task } from '@tornotron/echno-core/task/types';
import { markFinishingTasks } from './finishing-tasks';

function task(
  id: number,
  end: string | undefined,
  options: {
    start?: string | null;
    status?: TaskStatus;
    progress?: number;
  } = {}
): Task {
  const start = options.start === undefined ? '2026-03-01' : options.start;
  return {
    id,
    projectId: 1,
    title: `Task ${id}`,
    status: options.status ?? TaskStatus.upcoming,
    progress: options.progress ?? 0,
    startDate: start ? new Date(`${start}T00:00:00Z`) : undefined,
    endDate: end ? new Date(`${end}T00:00:00Z`) : undefined,
  } as Task;
}

describe('markFinishingTasks', () => {
  test('a task with no start date is not drawn, so it does not set the finish', () => {
    const result = markFinishingTasks([
      task(1, '2026-04-30', { start: null }),
      task(2, '2026-03-30'),
    ]);
    expect(result.finishCount).toBe(1);
    expect(result.tasks[0]!.setsFinish).toBe(false);
    expect(result.tasks[1]!.setsFinish).toBe(true);
    expect(result.projectEnd?.toISOString().slice(0, 10)).toBe('2026-03-30');
  });

  test('a completed task ending last keeps its status and is not counted', () => {
    const result = markFinishingTasks([
      task(1, '2026-03-30', { status: TaskStatus.completed }),
      task(2, '2026-03-26'),
    ]);
    expect(result.finishCount).toBe(0);
    expect(result.tasks[0]!.setsFinish).toBe(false);
    expect(result.tasks[0]!.endsNearFinish).toBe(false);
    expect(result.tasks[1]!.endsNearFinish).toBe(true);
  });

  test('a task at 100% not marked Completed is never marked', () => {
    const result = markFinishingTasks([
      task(1, '2026-03-30', { progress: 100 }),
      task(2, '2026-03-28', { progress: 100 }),
      task(3, '2026-03-26'),
    ]);
    expect(result.finishCount).toBe(0);
    expect(result.tasks[0]!.setsFinish).toBe(false);
    expect(result.tasks[1]!.endsNearFinish).toBe(false);
    expect(result.tasks[2]!.endsNearFinish).toBe(true);
  });

  test('a project with every task completed has nothing setting the finish', () => {
    const result = markFinishingTasks([
      task(1, '2026-03-30', { status: TaskStatus.completed }),
      task(2, '2026-03-30', { status: TaskStatus.completed }),
    ]);
    expect(result.finishCount).toBe(0);
    expect(result.tasks.some((t) => t.setsFinish || t.endsNearFinish)).toBe(
      false
    );
  });

  test('no charted task means no finish date and no marks', () => {
    const result = markFinishingTasks([task(1, '2026-03-30', { start: null })]);
    expect(result.projectEnd).toBeUndefined();
    expect(result.finishCount).toBe(0);
  });
});
