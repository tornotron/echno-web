/**
 * The employee's own leave calendar on My Leaves: a request opens on click,
 * and a free working day starts a new request for that date.
 */
import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render } from '@testing-library/react';
import {
  HalfDayType,
  LeaveStatus,
  type LeaveRequest,
} from '@tornotron/echno-core/leave/types';

const push = mock((_href: string) => {});
mock.module('next/navigation', () => ({
  useRouter: () => ({ push }),
}));
// The working-time reads may be refused for an employee; nothing comes back.
mock.module('@tornotron/echno-core/holidays/hooks', () => ({
  useWorkingWeek: () => ({ data: undefined }),
  useHolidaysForYear: () => ({
    data: [
      {
        id: 1,
        organizationId: 1,
        holidayDate: new Date(2026, 11, 25),
        holidayDateIso: '2026-12-25',
        name: 'Christmas',
      },
    ],
  }),
}));

const { MyLeaveCalendar } = await import('./my-leave-calendar');

const request = {
  id: 42,
  requestNumber: 'LR-42',
  employeeId: 1,
  leavePolicyId: 1,
  leaveTypeName: 'Casual',
  startDate: new Date(2026, 11, 7),
  endDate: new Date(2026, 11, 8),
  endHalfDayType: HalfDayType.FIRST_HALF,
  totalDays: 1.5,
  reason: '',
  status: LeaveStatus.PENDING_APPROVAL,
} as LeaveRequest;

afterEach(() => {
  cleanup();
  push.mockClear();
});

describe('MyLeaveCalendar', () => {
  test('shows each day of a request with its type, status and half', () => {
    const { getByLabelText } = render(
      <MyLeaveCalendar
        requests={[request]}
        initialMonth={new Date(2026, 11, 1)}
      />
    );
    expect(getByLabelText('Casual, Pending, Dec 7, 2026')).toBeInTheDocument();
    expect(
      getByLabelText('Casual, Pending, first half, Dec 8, 2026')
    ).toBeInTheDocument();
  });

  test('clicking a request opens it', () => {
    const { getByLabelText } = render(
      <MyLeaveCalendar
        requests={[request]}
        initialMonth={new Date(2026, 11, 1)}
      />
    );
    fireEvent.click(getByLabelText('Casual, Pending, Dec 7, 2026'));
    expect(push).toHaveBeenCalledTimes(1);
    expect(push.mock.calls[0]?.[0]).toContain('/42');
  });

  test('clicking a free working day starts a request for that date', () => {
    const { getByTestId } = render(
      <MyLeaveCalendar
        requests={[request]}
        initialMonth={new Date(2026, 11, 1)}
      />
    );
    fireEvent.click(getByTestId('day-2026-12-10'));
    expect(push.mock.calls[0]?.[0]).toContain('date=2026-12-10');
  });

  test('weekends, holidays and days already on leave do not start a request', () => {
    const { getByTestId, getByText } = render(
      <MyLeaveCalendar
        requests={[request]}
        initialMonth={new Date(2026, 11, 1)}
      />
    );
    expect(getByText('Christmas')).toBeInTheDocument();
    fireEvent.click(getByTestId('day-2026-12-12')); // Saturday
    fireEvent.click(getByTestId('day-2026-12-25')); // holiday
    fireEvent.click(getByTestId('day-2026-12-07')); // pending leave
    expect(push).not.toHaveBeenCalled();
  });
});
