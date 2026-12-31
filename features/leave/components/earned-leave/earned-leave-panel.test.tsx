/**
 * The Earned Leave panel shows the accrual months and the encashable state,
 * lets an employee ask to encash only when the rules allow it (saying why
 * not otherwise), and offers cancel on a pending request only.
 */
import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render } from '@testing-library/react';
import {
  parseEarnedLeaveAccrual,
  parseEarnedLeaveSettings,
  parseLeaveBalance,
  parseLeaveEncashment,
} from '@tornotron/echno-core/leave/types';

const originals = {
  hooks: { ...(await import('@tornotron/echno-core/leave/hooks')) },
};

const baseSettings = {
  leavePolicyId: 3,
  leavePolicyName: 'Earned Leave',
  accrualEnabled: true,
  accrualDays: 0.5,
  accrualPerDaysWorked: 20,
  accrualFrom: '2027-01-01',
  encashmentEnabled: true,
  encashmentThreshold: 36,
  encashmentMaxDaysPerRequest: 10,
};

let settings = parseEarnedLeaveSettings(baseSettings);
let available = 40;
let requests = [] as ReturnType<typeof parseLeaveEncashment>[];

const requestMutate = mock((_dto: object, _options?: object) => {});
const cancelMutate = mock((_variables: object, _options?: object) => {});
const page = <T,>(content: T[]) => ({
  data: {
    content,
    totalPages: 1,
    totalElements: content.length,
    number: 0,
    size: 10,
    hasMore: false,
  },
  isLoading: false,
});

mock.module('@tornotron/echno-core/leave/hooks', () => ({
  ...originals.hooks,
  useEarnedLeaveSettings: () => ({ data: settings, isLoading: false }),
  useEmployeeBalances: () => ({
    data: [
      parseLeaveBalance({
        id: 1,
        employeeId: 7,
        leavePolicyId: 2,
        availableBalance: 99,
      }),
      parseLeaveBalance({
        id: 2,
        employeeId: 7,
        leavePolicyId: 3,
        availableBalance: available,
        bookableBalance: available,
      }),
    ],
  }),
  useEarnedLeaveAccruals: () =>
    page([
      parseEarnedLeaveAccrual({
        id: 'a1',
        employeeId: 7,
        leavePolicyId: 3,
        periodYear: 2027,
        periodMonth: 1,
        daysWorked: 21.5,
        accrualDays: 0.5,
        accrualPerDaysWorked: 20,
        daysCredited: 0.5,
      }),
    ]),
  useEmployeeEncashments: () => page(requests),
  useRequestEncashment: () => ({ mutate: requestMutate, isPending: false }),
  useCancelEncashment: () => ({ mutate: cancelMutate, isPending: false }),
}));

const { EarnedLeavePanel } = await import('./earned-leave-panel');

const encashment = (id: string, status: string) =>
  parseLeaveEncashment({
    id,
    employeeId: 7,
    leavePolicyId: 3,
    days: 4,
    status,
  });

afterEach(() => {
  cleanup();
  settings = parseEarnedLeaveSettings(baseSettings);
  available = 40;
  requests = [];
  requestMutate.mockClear();
  cancelMutate.mockClear();
});

afterAll(() => {
  mock.module('@tornotron/echno-core/leave/hooks', () => originals.hooks);
});

describe('EarnedLeavePanel', () => {
  test('shows nothing until a policy is named as Earned Leave', () => {
    settings = parseEarnedLeaveSettings({
      ...baseSettings,
      leavePolicyId: null,
    });
    const view = render(<EarnedLeavePanel employeeId={7} mode="self" />);
    expect(view.container.textContent).toBe('');
  });

  test('lists the accrual months and the balance against the threshold', () => {
    const view = render(<EarnedLeavePanel employeeId={7} mode="hr" />);
    expect(view.getByText('Jan 2027')).toBeTruthy();
    expect(view.getByText('21.5')).toBeTruthy();
    expect(view.getByText('40 days')).toBeTruthy();
    expect(view.container.textContent).toContain('has reached the threshold');
  });

  test('HR sees no request form and no cancel', () => {
    requests = [encashment('r1', 'PENDING')];
    const view = render(<EarnedLeavePanel employeeId={7} mode="hr" />);
    expect(view.queryByText('Request encashment')).toBeNull();
    expect(view.queryByText('Cancel')).toBeNull();
  });

  test('under the threshold the form is off and says how far short', () => {
    available = 30;
    const view = render(<EarnedLeavePanel employeeId={7} mode="self" />);
    const button = view.getByText('Request encashment').closest('button')!;
    expect(button.disabled).toBe(true);
    expect(view.container.textContent).toContain('You need 6 more');
  });

  test('with encashment off the form says so', () => {
    settings = parseEarnedLeaveSettings({
      ...baseSettings,
      encashmentEnabled: false,
    });
    const view = render(<EarnedLeavePanel employeeId={7} mode="self" />);
    expect(
      view.getByText('Request encashment').closest('button')!.disabled
    ).toBe(true);
    expect(
      view.getByText(/does not allow Earned Leave encashment/)
    ).toBeTruthy();
  });

  test('sends the days and note, and refuses more than the cap', () => {
    const view = render(<EarnedLeavePanel employeeId={7} mode="self" />);
    const days = view.getByLabelText('Days') as HTMLInputElement;

    fireEvent.change(days, { target: { value: '12' } });
    fireEvent.click(view.getByText('Request encashment'));
    expect(requestMutate).not.toHaveBeenCalled();
    expect(view.getByText('You can ask for at most 10 days.')).toBeTruthy();

    fireEvent.change(days, { target: { value: '8.5' } });
    fireEvent.change(view.getByLabelText('Note for HR (optional)'), {
      target: { value: ' Festival ' },
    });
    fireEvent.click(view.getByText('Request encashment'));
    expect(requestMutate.mock.calls[0]![0]).toEqual({
      employeeId: 7,
      days: 8.5,
      note: 'Festival',
    });
  });

  test('a pending request blocks a second and can be cancelled', () => {
    requests = [encashment('r1', 'PENDING'), encashment('r2', 'APPROVED')];
    const view = render(<EarnedLeavePanel employeeId={7} mode="self" />);
    expect(view.getByText(/already have a request/)).toBeTruthy();

    const cancels = view.getAllByText('Cancel');
    expect(cancels).toHaveLength(1);
    fireEvent.click(cancels[0]!);
    expect(cancelMutate.mock.calls[0]![0]).toEqual({ id: 'r1' });
  });
});
