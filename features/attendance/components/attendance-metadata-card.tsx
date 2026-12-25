'use client';

import { DetailField } from '@/components/shared/detail-summary';
import {
  getClockEventLabel,
  type Attendance,
} from '@tornotron/echno-core/attendance/types';
import { format } from 'date-fns';
import {
  describeMarkedBy,
  describeMarkedFrom,
  supervisorMarkedEvents,
} from '../lib/marked-by';

interface Props {
  attendance: Attendance;
}

/** Record timestamps and supervisor marking, as fields of the details strip. */
export function AttendanceMetadataCard({ attendance }: Props) {
  const markedBySupervisor = supervisorMarkedEvents(attendance);
  return (
    <>
      <DetailField label="Created At">
        {format(attendance.createdAt, 'MMM d, yyyy h:mm a')}
      </DetailField>
      <DetailField label="Last Updated">
        {format(attendance.updatedAt, 'MMM d, yyyy h:mm a')}
      </DetailField>
      {markedBySupervisor.length > 0 && (
        <DetailField
          label="Marked on behalf of the employee"
          className="sm:col-span-2 lg:col-span-3"
        >
          <ul className="space-y-1 text-sm font-normal" data-testid="marked-by">
            {markedBySupervisor.map((event) => (
              <li key={event.id}>
                <span className="font-medium">
                  {getClockEventLabel(event.eventType)}
                </span>
                : {describeMarkedBy(event)}
                {describeMarkedFrom(event) && (
                  <span className="block font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    from {describeMarkedFrom(event)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </DetailField>
      )}
    </>
  );
}
