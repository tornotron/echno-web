import { TaskStatus, type Task } from '@tornotron/echno-core/task/types';

/**
 * Whether a task is finished: marked Completed, or at 100% progress.
 *
 * This is the backend's rule (`ProjectCompletion`, `TaskRepository.countByStage`). The task
 * form sets status and progress separately, so either one can be true without the other. Use
 * it wherever the question is "is this task done". Status badges, filters and pickers show
 * the status itself.
 */
export function isTaskComplete(
  task: Pick<Task, 'status' | 'progress'>
): boolean {
  return task.status === TaskStatus.completed || task.progress >= 100;
}

/** Whether an unfinished task carries the given status, for counts beside a Completed one. */
export function isOpenTaskWithStatus(
  task: Pick<Task, 'status' | 'progress'>,
  status: TaskStatus
): boolean {
  return !isTaskComplete(task) && task.status === status;
}
