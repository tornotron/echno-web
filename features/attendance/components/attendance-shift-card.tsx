'use client';

import { DetailField } from '@/components/shared/detail-summary';
import type { Attendance } from '@tornotron/echno-core/attendance/types';

interface Props {
  attendance: Attendance;
}

/** The shift the day was measured against, as fields of the details strip. */
export function AttendanceShiftCard({ attendance }: Props) {
  const { shiftTiming } = attendance;

  return (
    <>
      <DetailField label="Shift Name">{shiftTiming.shiftName}</DetailField>
      <DetailField label="Start Time">{shiftTiming.startTime}</DetailField>
      <DetailField label="End Time">{shiftTiming.endTime}</DetailField>
      <DetailField label="Lunch Break">
        {shiftTiming.lunchBreakStart} – {shiftTiming.lunchBreakEnd}
      </DetailField>
      <DetailField label="Grace Period">
        {shiftTiming.gracePeriodMinutes} min
      </DetailField>
      <DetailField label="Min Work Hours">
        {shiftTiming.minimumWorkHours}h
      </DetailField>
    </>
  );
}
