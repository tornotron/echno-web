'use client';

import { DetailField } from '@/components/shared/detail-summary';
import type { Attendance } from '@tornotron/echno-core/attendance/types';
import { format } from 'date-fns';

interface Props {
  attendance: Attendance;
}

/** Who approved the day and when, as fields of the details strip. */
export function AttendanceApprovalInfoCard({ attendance }: Props) {
  if (!attendance.approvedBy || !attendance.approvedAt) return null;

  return (
    <>
      <DetailField label="Approved By">{attendance.approvedBy}</DetailField>
      <DetailField label="Approved At">
        {format(attendance.approvedAt, 'MMM d, yyyy h:mm a')}
      </DetailField>
    </>
  );
}
