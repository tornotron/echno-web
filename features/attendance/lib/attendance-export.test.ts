import { describe, expect, test } from 'bun:test';
import {
  AttendanceStatus,
  type Attendance,
} from '@tornotron/echno-core/attendance/types';
import { attendanceCsvRows } from './attendance-export';

const record = {
  date: new Date(2026, 11, 25),
  employeeName: 'Asha',
  employeeId: 7,
  projectName: 'Tower A',
  shiftTiming: { shiftName: 'Day' },
  status: AttendanceStatus.present,
  morningClockIn: { timestamp: new Date(2026, 11, 25, 9, 5) },
  workDuration: { hours: 3, minutes: 30 },
  approvalStatus: 'pending',
} as unknown as Attendance;

describe('attendanceCsvRows', () => {
  test('writes a header and the record, blank where nothing was recorded', () => {
    const [header, row] = attendanceCsvRows(record);
    expect(row).toHaveLength(header!.length);
    expect(row!.slice(0, 5)).toEqual([
      '2026-12-25',
      'Asha',
      '7',
      'Tower A',
      'Day',
    ]);
    expect(row!.slice(6, 11)).toEqual(['09:05', '', '', '', '3h 30m']);
  });
});
