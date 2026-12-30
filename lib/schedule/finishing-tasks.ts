import { isTaskComplete } from '@/lib/tasks/is-task-complete';
import { addDays } from 'date-fns';
import { type Task } from '@tornotron/echno-core/task/types';

/** A task with the two finish marks the Schedule tab shows. */
export type FinishMarkedTask = Task & {
  /** Not completed, and ends on the latest planned finish among the charted tasks. */
  setsFinish: boolean;
  /** Not completed, and ends within 7 days before that finish. */
  endsNearFinish: boolean;
};

export interface FinishSummary {
  /** Every task, in the order given, with its marks. */
  tasks: FinishMarkedTask[];
  /** Latest planned finish among the charted tasks; absent when none is charted. */
  projectEnd?: Date;
  /** How many tasks carry `setsFinish`. The banner and the summary card show this. */
  finishCount: number;
}

/** A task is drawn on the chart only when it has both a start and an end date. */
export function isCharted(task: Task): boolean {
  return Boolean(task.startDate && task.endDate);
}

/**
 * Marks the tasks ending on the latest date, and those ending within 7 days of
 * it. The banner, the summary card and the chart all read this one result, so
 * they always agree:
 *
 * - Only charted tasks (both dates) count. A task with an end date and no start
 *   is not drawn, so it neither sets the finish nor is counted.
 * - A completed task is never marked. It keeps its Completed colour, and when
 *   every task ending last is completed no task sets the finish.
 *
 * Tasks have no links between them, so this cannot say which delays would move
 * the finish date, and the labels do not claim to.
 */
export function markFinishingTasks(tasks: Task[]): FinishSummary {
  const charted = tasks.filter((t) => isCharted(t));
  if (charted.length === 0) {
    return {
      tasks: tasks.map((t) => ({
        ...t,
        setsFinish: false,
        endsNearFinish: false,
      })),
      finishCount: 0,
    };
  }

  const projectEnd = new Date(
    Math.max(...charted.map((t) => t.endDate!.getTime()))
  );
  const nearFinish = addDays(projectEnd, -7);

  let finishCount = 0;
  const marked = tasks.map((task) => {
    const open = isCharted(task) && !isTaskComplete(task);
    const setsFinish = open && task.endDate! >= projectEnd;
    const endsNearFinish = open && !setsFinish && task.endDate! >= nearFinish;
    if (setsFinish) finishCount += 1;
    return { ...task, setsFinish, endsNearFinish };
  });

  return { tasks: marked, projectEnd, finishCount };
}
