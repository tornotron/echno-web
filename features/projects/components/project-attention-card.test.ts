import { describe, expect, test } from 'bun:test';
import { TaskStatus, type Task } from '@tornotron/echno-core/task/types';
import { IssueStatus, type Issue } from '@tornotron/echno-core/issue/types';
import { selectAttentionItems } from './project-attention-card';

const now = new Date('2026-12-31T10:00:00Z');

function task(
  id: number,
  endDate: string | undefined,
  extra: Partial<Task> = {}
) {
  return {
    id,
    projectId: 7,
    title: `Task ${id}`,
    progress: 0,
    status: TaskStatus.onGoing,
    endDate: endDate ? new Date(endDate) : undefined,
    ...extra,
  } as Task;
}

function issue(id: number, status: IssueStatus, createdAt: string) {
  return {
    id,
    title: `Issue ${id}`,
    status,
    createdAt: new Date(createdAt),
  } as Issue;
}

describe('selectAttentionItems', () => {
  test('lists unfinished overdue tasks, longest overdue first, then open issues oldest first', () => {
    const { items, total } = selectAttentionItems(
      7,
      [
        task(1, '2026-12-20'),
        task(2, '2026-12-01'),
        task(3, '2027-01-10'),
        task(4, '2026-11-01', { status: TaskStatus.completed }),
        task(5, '2026-11-01', { progress: 100 }),
        task(6, undefined),
      ],
      [
        issue(10, IssueStatus.open, '2026-12-15'),
        issue(11, IssueStatus.resolved, '2026-10-01'),
        issue(12, IssueStatus.open, '2026-12-02'),
      ],
      now
    );

    expect(items.map((i) => i.key)).toEqual([
      'task-2',
      'task-1',
      'issue-12',
      'issue-10',
    ]);
    expect(total).toBe(4);
    expect(items[0]!.href).toBe(
      '/users/dashboard/projects/all-projects/7/tasks/2'
    );
    expect(items[2]!.href).toBe(
      '/users/dashboard/projects/all-projects/7/issues/12'
    );
  });

  test('caps the list and still reports the full count', () => {
    const tasks = Array.from({ length: 8 }, (_, i) =>
      task(i + 1, '2026-12-01')
    );
    const { items, total } = selectAttentionItems(7, tasks, [], now, 5);
    expect(items).toHaveLength(5);
    expect(total).toBe(8);
  });
});
