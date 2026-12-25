/**
 * features/leave/components/calendar/my-leave-calendar.tsx
 *
 * The employee's own leave, a month at a time, on My Leaves. Each day shows
 * the leave type, its status and whether it is a full or a half day; clicking
 * a request opens it, and clicking a free working day starts a new request
 * for that date.
 *
 * Non-working days and holidays come from the organisation's working week
 * and holiday list. Reading those needs the working-time permission, which
 * not every employee holds; without it the calendar falls back to a Monday
 * to Friday week and shows no holidays.
 */

'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Button } from '@/components/shadcn/button';
import { cn } from '@/lib/utils';
import {
  HalfDayType,
  LeaveStatus,
  type LeaveRequest,
} from '@tornotron/echno-core/leave/types';
import {
  useHolidaysForYear,
  useWorkingWeek,
} from '@tornotron/echno-core/holidays/hooks';
import { getLeaveStatusClasses } from '@/features/leave/components/leave-status-badge';
import { leaveStatusLabel } from '@/features/leave/lib/leave-status-label';
import {
  BLOCKING_STATUSES,
  DEFAULT_WORKING_DAYS,
  dayKey,
  isWorkingDay,
  leaveDaysByDate,
} from '@/features/leave/lib/my-leave-calendar';
import { routes } from '@/nav';

const WEEK_OPTIONS = { weekStartsOn: 1 as const };

const HALF_LABEL: Record<HalfDayType, string> = {
  [HalfDayType.FULL_DAY]: '',
  [HalfDayType.FIRST_HALF]: 'first half',
  [HalfDayType.SECOND_HALF]: 'second half',
};

const LEGEND: LeaveStatus[] = [
  LeaveStatus.APPROVED,
  LeaveStatus.PENDING_APPROVAL,
  LeaveStatus.REJECTED,
  LeaveStatus.CANCELLED,
  LeaveStatus.WITHDRAWN,
];

interface MyLeaveCalendarProps {
  requests: readonly LeaveRequest[];
  /** First month shown; defaults to the current month. */
  initialMonth?: Date;
}

export function MyLeaveCalendar({
  requests,
  initialMonth,
}: MyLeaveCalendarProps) {
  const router = useRouter();
  const [month, setMonth] = useState(() =>
    startOfMonth(initialMonth ?? new Date())
  );

  const { data: workingWeek } = useWorkingWeek();
  const { data: holidays } = useHolidaysForYear(month.getFullYear());
  const workingDays = workingWeek?.workingDays?.length
    ? workingWeek.workingDays
    : DEFAULT_WORKING_DAYS;

  const { days, leaveByDate } = useMemo(() => {
    const gridStart = startOfWeek(startOfMonth(month), WEEK_OPTIONS);
    const gridEnd = endOfWeek(endOfMonth(month), WEEK_OPTIONS);
    const out: Date[] = [];
    for (let d = gridStart; d <= gridEnd; d = addDays(d, 1)) out.push(d);
    return {
      days: out,
      leaveByDate: leaveDaysByDate(requests, gridStart, gridEnd),
    };
  }, [month, requests]);

  const holidayByDate = useMemo(
    () => new Map((holidays ?? []).map((h) => [h.holidayDateIso, h.name])),
    [holidays]
  );

  const openRequest = (id: number) =>
    router.push(
      `${routes.workforce.leaves.manage.requests.detail(id).href}?from=employee-dashboard`
    );
  const startRequest = (day: Date) =>
    router.push(`${routes.attendance.myLeaves.apply}?date=${dayKey(day)}`);

  return (
    <Card id="leave-calendar">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-sm font-semibold">
              My Leave Calendar
            </CardTitle>
            <CardDescription className="text-xs">
              Click a request to open it, or a free working day to apply for
              leave on it
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous month"
              onClick={() => setMonth((m) => subMonths(m, 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span
              className="min-w-28 text-center text-sm font-medium"
              data-testid="calendar-month"
            >
              {format(month, 'MMMM yyyy')}
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next month"
              onClick={() => setMonth((m) => addMonths(m, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-7 text-center text-xs font-semibold text-zinc-500">
          {days.slice(0, 7).map((d) => (
            <div key={d.toISOString()} className="py-1">
              {format(d, 'EEE')}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 border-t border-l">
          {days.map((day) => {
            const key = dayKey(day);
            const entries = leaveByDate.get(key) ?? [];
            const holiday = holidayByDate.get(key);
            const working = isWorkingDay(day, workingDays) && !holiday;
            const inMonth = isSameMonth(day, month);
            const free =
              inMonth &&
              working &&
              !entries.some((e) => BLOCKING_STATUSES.has(e.request.status));
            return (
              <div
                key={key}
                data-testid={`day-${key}`}
                className={cn(
                  'min-h-16 border-r border-b p-1 sm:min-h-24',
                  !working && 'bg-muted/50',
                  !inMonth && 'text-muted-foreground opacity-60',
                  free && 'hover:bg-muted/40 cursor-pointer'
                )}
                onClick={free ? () => startRequest(day) : undefined}
                title={
                  free ? `Apply for leave on ${format(day, 'PP')}` : undefined
                }
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      'text-xs font-medium',
                      isToday(day) &&
                        'bg-primary text-primary-foreground flex h-5 w-5 items-center justify-center rounded-full'
                    )}
                  >
                    {format(day, 'd')}
                  </span>
                </div>
                {/* Holidays plug in from the organisation's holiday list. */}
                {holiday && (
                  <div className="mt-0.5 truncate text-[10px] text-zinc-500">
                    {holiday}
                  </div>
                )}
                <div className="mt-0.5 space-y-0.5">
                  {entries.map(({ request, half }) => (
                    <button
                      key={request.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openRequest(request.id);
                      }}
                      className={cn(
                        'block w-full truncate rounded-sm px-1 text-left text-[10px] leading-4',
                        getLeaveStatusClasses(request.status),
                        (request.status === LeaveStatus.CANCELLED ||
                          request.status === LeaveStatus.WITHDRAWN ||
                          request.status === LeaveStatus.REJECTED) &&
                          'line-through opacity-70'
                      )}
                      aria-label={`${request.leaveTypeName ?? 'Leave'}, ${leaveStatusLabel(request.status)}${
                        HALF_LABEL[half] ? `, ${HALF_LABEL[half]}` : ''
                      }, ${format(day, 'PP')}`}
                    >
                      {request.leaveTypeName ?? 'Leave'}
                      {HALF_LABEL[half] && (
                        <span className="ml-1 opacity-80">
                          (½ {HALF_LABEL[half].split(' ')[0]})
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {LEGEND.map((status) => (
            <span
              key={status}
              className={cn('rounded-sm px-1.5', getLeaveStatusClasses(status))}
            >
              {leaveStatusLabel(status)}
            </span>
          ))}
          <span className="bg-muted/50 rounded-sm border px-1.5">
            Non-working day or holiday
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
