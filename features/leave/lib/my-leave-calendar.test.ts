import { describe, expect, test } from 'bun:test';
import {
  HalfDayType,
  LeaveStatus,
  type LeaveRequest,
} from '@tornotron/echno-core/leave/types';
import { halfForDay, isWorkingDay, leaveDaysByDate } from './my-leave-calendar';

const d = (iso: string) => new Date(`${iso}T00:00:00`);

function request(
  id: number,
  start: string,
  end: string,
  status = LeaveStatus.APPROVED,
  startHalfDayType?: HalfDayType,
  endHalfDayType?: HalfDayType
): LeaveRequest {
  return {
    id,
    requestNumber: `LR-${id}`,
    employeeId: 1,
    leavePolicyId: 1,
    leaveTypeName: 'Casual',
    startDate: d(start),
    endDate: d(end),
    startHalfDayType,
    endHalfDayType,
    totalDays: 1,
    reason: '',
    status,
  } as LeaveRequest;
}

describe('halfForDay', () => {
  test('only the first and last day of a range can be a half', () => {
    const r = request(
      1,
      '2026-12-07',
      '2026-12-09',
      LeaveStatus.APPROVED,
      HalfDayType.SECOND_HALF,
      HalfDayType.FIRST_HALF
    );
    expect(halfForDay(r, d('2026-12-07'))).toBe(HalfDayType.SECOND_HALF);
    expect(halfForDay(r, d('2026-12-08'))).toBe(HalfDayType.FULL_DAY);
    expect(halfForDay(r, d('2026-12-09'))).toBe(HalfDayType.FIRST_HALF);
  });

  test('a one-day request keeps its half, or is full when the halves differ', () => {
    const half = request(
      2,
      '2026-12-07',
      '2026-12-07',
      LeaveStatus.APPROVED,
      HalfDayType.FIRST_HALF,
      HalfDayType.FIRST_HALF
    );
    expect(halfForDay(half, d('2026-12-07'))).toBe(HalfDayType.FIRST_HALF);
    const both = request(
      3,
      '2026-12-07',
      '2026-12-07',
      LeaveStatus.APPROVED,
      HalfDayType.FIRST_HALF,
      HalfDayType.SECOND_HALF
    );
    expect(halfForDay(both, d('2026-12-07'))).toBe(HalfDayType.FULL_DAY);
    const unset = request(4, '2026-12-07', '2026-12-07');
    expect(halfForDay(unset, d('2026-12-07'))).toBe(HalfDayType.FULL_DAY);
  });
});

describe('leaveDaysByDate', () => {
  test('spreads each request over its days, clipped to the window, without drafts', () => {
    const byDate = leaveDaysByDate(
      [
        request(1, '2026-11-29', '2026-12-02'),
        request(2, '2026-12-02', '2026-12-02', LeaveStatus.PENDING_APPROVAL),
        request(3, '2026-12-03', '2026-12-03', LeaveStatus.DRAFT),
      ],
      d('2026-12-01'),
      d('2026-12-31')
    );
    expect([...byDate.keys()]).toEqual(['2026-12-01', '2026-12-02']);
    expect(byDate.get('2026-12-02')?.map((e) => e.request.id)).toEqual([1, 2]);
  });
});

describe('isWorkingDay', () => {
  test('defaults to Monday to Friday and honours a configured week', () => {
    expect(isWorkingDay(d('2026-12-25'))).toBe(true); // Friday
    expect(isWorkingDay(d('2026-12-26'))).toBe(false); // Saturday
    expect(isWorkingDay(d('2026-12-26'), ['SATURDAY'])).toBe(true);
  });
});
