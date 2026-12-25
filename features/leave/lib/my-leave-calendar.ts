/**
 * features/leave/lib/my-leave-calendar.ts
 *
 * Date arithmetic for the employee's own leave calendar on My Leaves: which
 * request covers which day, and whether that day is a full or a half day.
 */

import { addDays, format, isAfter, isBefore, startOfDay } from 'date-fns';
import {
  HalfDayType,
  LeaveStatus,
  type LeaveRequest,
} from '@tornotron/echno-core/leave/types';
import type { DayOfWeek } from '@tornotron/echno-core/holidays/types';

export interface MyLeaveDay {
  request: LeaveRequest;
  half: HalfDayType;
}

/** Monday to Friday, the backend's working week until an admin changes it. */
export const DEFAULT_WORKING_DAYS: readonly DayOfWeek[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
];

export function dayKey(day: Date): string {
  return format(day, 'yyyy-MM-dd');
}

export function isWorkingDay(
  day: Date,
  workingDays: readonly DayOfWeek[] = DEFAULT_WORKING_DAYS
): boolean {
  return workingDays.includes(format(day, 'EEEE').toUpperCase() as DayOfWeek);
}

/**
 * The part of `day` a request takes. Only the first and last day of a range
 * can be a half; a one-day request whose two halves differ is a full day.
 */
export function halfForDay(request: LeaveRequest, day: Date): HalfDayType {
  const start = dayKey(request.startDate);
  const end = dayKey(request.endDate);
  const key = dayKey(day);
  const startHalf = request.startHalfDayType ?? HalfDayType.FULL_DAY;
  const endHalf = request.endHalfDayType ?? HalfDayType.FULL_DAY;
  if (start === end) {
    return startHalf !== HalfDayType.FULL_DAY &&
      endHalf !== HalfDayType.FULL_DAY &&
      startHalf !== endHalf
      ? HalfDayType.FULL_DAY
      : startHalf;
  }
  if (key === start) return startHalf;
  if (key === end) return endHalf;
  return HalfDayType.FULL_DAY;
}

/** Statuses that hold a day: a new request on it would clash. */
export const BLOCKING_STATUSES: ReadonlySet<LeaveStatus> = new Set([
  LeaveStatus.PENDING_APPROVAL,
  LeaveStatus.APPROVED,
]);

/**
 * Every day from `from` to `to` (inclusive) that a request covers, keyed by
 * `yyyy-MM-dd`. Drafts are left out: they are not a request yet.
 */
export function leaveDaysByDate(
  requests: readonly LeaveRequest[],
  from: Date,
  to: Date
): Map<string, MyLeaveDay[]> {
  const byDate = new Map<string, MyLeaveDay[]>();
  const first = startOfDay(from);
  const last = startOfDay(to);
  for (const request of requests) {
    if (request.status === LeaveStatus.DRAFT) continue;
    let day = startOfDay(request.startDate);
    const end = startOfDay(request.endDate);
    if (isBefore(day, first)) day = first;
    while (!isAfter(day, end) && !isAfter(day, last)) {
      const key = dayKey(day);
      const list = byDate.get(key) ?? [];
      list.push({ request, half: halfForDay(request, day) });
      byDate.set(key, list);
      day = addDays(day, 1);
    }
  }
  return byDate;
}
