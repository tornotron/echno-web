/** CSV export of one attendance record, as the detail page shows it. */

import { format } from 'date-fns';
import {
  getAttendanceStatusLabel,
  type Attendance,
} from '@tornotron/echno-core/attendance/types';
import type { CsvRows } from '@/lib/utils/csv-utils';

/** Header row, then the record. */
export function attendanceCsvRows(record: Attendance): CsvRows {
  const time = (at: Date | undefined) => (at ? format(at, 'HH:mm') : '');
  return [
    [
      'Date',
      'Employee',
      'Employee ID',
      'Project',
      'Shift',
      'Status',
      'Clock In',
      'Lunch Start',
      'Lunch End',
      'Clock Out',
      'Work Hours',
      'Approval',
      'Approved By',
      'Remarks',
    ],
    [
      format(record.date, 'yyyy-MM-dd'),
      record.employeeName,
      String(record.employeeId),
      record.projectName,
      record.shiftTiming.shiftName,
      getAttendanceStatusLabel(record.status),
      time(record.morningClockIn?.timestamp),
      time(record.lunchBreakStart?.timestamp),
      time(record.lunchBreakEnd?.timestamp),
      time(record.eveningClockOut?.timestamp),
      `${record.workDuration.hours}h ${record.workDuration.minutes}m`,
      record.approvalStatus,
      record.approvedBy ?? '',
      record.remarks ?? '',
    ],
  ];
}
