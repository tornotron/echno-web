/**
 * HR's encashment queue says that payment happens outside Echno, offers
 * approve and reject on pending requests only, sends the note with the
 * decision, and runs the accrual on demand.
 */
import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { parseLeaveEncashment } from '@tornotron/echno-core/leave/types';

const originals = {
  hooks: { ...(await import('@tornotron/echno-core/leave/hooks')) },
};

const approve = mock((_variables: object, _options?: object) => {});
const reject = mock((_variables: object, _options?: object) => {});
const run = mock((_variables: unknown, _options?: object) => {});
const queueCalls: unknown[][] = [];

const rows = [
  parseLeaveEncashment({
    id: 'r1',
    employeeId: 7,
    employeeName: 'Asha Menon',
    leavePolicyId: 3,
    days: 10,
    balanceAtRequest: 38.5,
    status: 'PENDING',
    note: 'Festival',
  }),
  parseLeaveEncashment({
    id: 'r2',
    employeeId: 8,
    employeeName: 'Ravi',
    leavePolicyId: 3,
    days: 4,
    status: 'APPROVED',
  }),
];

mock.module('@tornotron/echno-core/leave/hooks', () => ({
  ...originals.hooks,
  useEncashmentQueue: (...args: unknown[]) => {
    queueCalls.push(args);
    return {
      data: {
        content: rows,
        totalPages: 1,
        totalElements: 2,
        number: 0,
        size: 10,
        hasMore: false,
      },
      isLoading: false,
    };
  },
  useApproveEncashment: () => ({ mutate: approve, isPending: false }),
  useRejectEncashment: () => ({ mutate: reject, isPending: false }),
  useRunEarnedLeaveAccrual: () => ({ mutate: run, isPending: false }),
}));

const { EncashmentQueue } = await import('./encashment-queue');

afterEach(() => {
  cleanup();
  approve.mockClear();
  reject.mockClear();
  run.mockClear();
  queueCalls.length = 0;
});

afterAll(() => {
  mock.module('@tornotron/echno-core/leave/hooks', () => originals.hooks);
});

describe('EncashmentQueue', () => {
  test('opens on the pending requests and says payment is made outside Echno', () => {
    const view = render(<EncashmentQueue />);
    expect(queueCalls[0]).toEqual(['PENDING', 0, 10]);
    expect(view.getByText('Payment happens outside Echno')).toBeTruthy();
    expect(view.getByText('Asha Menon')).toBeTruthy();
  });

  test('offers a decision on the pending request only', () => {
    const view = render(<EncashmentQueue />);
    expect(view.getAllByText('Approve')).toHaveLength(1);
    expect(view.getAllByText('Reject')).toHaveLength(1);
  });

  test('approving sends the note and warns the days come off the balance', () => {
    const view = render(<EncashmentQueue />);
    fireEvent.click(view.getByText('Approve'));

    expect(
      view.getByText(/10 days will come off Asha Menon's Earned Leave balance/)
    ).toBeTruthy();
    fireEvent.change(view.getByLabelText('Note (optional)'), {
      target: { value: 'Paid with January salary' },
    });
    const confirm = view.getAllByText('Approve').at(-1)!;
    fireEvent.click(confirm);

    expect(approve.mock.calls[0]![0]).toEqual({
      id: 'r1',
      note: 'Paid with January salary',
    });
    expect(reject).not.toHaveBeenCalled();
  });

  test('rejecting without a note sends none', () => {
    const view = render(<EncashmentQueue />);
    fireEvent.click(view.getByText('Reject'));
    fireEvent.click(view.getAllByText('Reject').at(-1)!);
    expect(reject.mock.calls[0]![0]).toEqual({ id: 'r1', note: undefined });
  });

  test('runs the accrual now', () => {
    const view = render(<EncashmentQueue />);
    fireEvent.click(view.getByText('Run accrual now'));
    expect(run).toHaveBeenCalledTimes(1);
  });
});
