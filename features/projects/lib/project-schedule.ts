import { ProjectStatus } from '@tornotron/echno-core/project/types';
import type { ProjectSummary } from '@tornotron/echno-core/project/types';
import { differenceInCalendarDays } from 'date-fns';

type Scheduled = Pick<ProjectSummary, 'status' | 'startDate' | 'endDate'>;

/** Work is over, or was called off: today no longer matters to the dates. */
const SETTLED = new Set<ProjectStatus>([
  ProjectStatus.completed,
  ProjectStatus.closed,
  ProjectStatus.cancelled,
  ProjectStatus.dropped,
]);

const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

/**
 * How much of the planned time has gone, 0 to 100. `null` when the dates do
 * not say, or when the project is settled or has not begun.
 */
export function timeUsedPercent(project: Scheduled, now: Date): number | null {
  const { startDate, endDate, status } = project;
  if (!startDate || !endDate || SETTLED.has(status)) return null;
  const total = endDate.getTime() - startDate.getTime();
  const gone = now.getTime() - startDate.getTime();
  if (total <= 0 || gone <= 0) return null;
  return Math.min(100, Math.round((gone / total) * 100));
}

/** The one date fact worth reading at a glance. */
export function scheduleNote(
  project: Scheduled,
  now: Date
): { text: string; late: boolean } | null {
  const { startDate, endDate, status } = project;
  if (SETTLED.has(status)) return null;
  const toStart = startDate ? differenceInCalendarDays(startDate, now) : 0;
  if (toStart > 0) return { text: `Starts in ${days(toStart)}`, late: false };
  if (!endDate) return null;
  const left = differenceInCalendarDays(endDate, now);
  if (left < 0) return { text: `${days(-left)} overdue`, late: true };
  if (left === 0) return { text: 'Due today', late: false };
  return { text: `${days(left)} left`, late: false };
}

/** No work is going on: on hold, closed or called off. */
const IDLE = new Set<ProjectStatus>([
  ProjectStatus.onHold,
  ProjectStatus.closed,
  ProjectStatus.cancelled,
  ProjectStatus.dropped,
]);

export const isIdleProject = (status: ProjectStatus) => IDLE.has(status);
