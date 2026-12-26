/**
 * Every leave mutation: what it sends, what it does to the cache, and what the
 * user is told, on success and on refusal.
 */
import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test';
import { createElement, type ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  type QueryKey,
} from '@tanstack/react-query';
import * as realServices from '@tornotron/echno-core/leave/services';
import * as realToast from '@/lib/styles/toast-styles';
import { leaveKeys } from '@tornotron/echno-core/leave/hooks/keys';

// Module mocks outlive this file, so both are put back afterwards.
const savedServices = { ...realServices };
const savedToast = { ...realToast };

const service = Object.fromEntries(
  [
    'createPolicy',
    'updatePolicy',
    'deletePolicy',
    'activatePolicy',
    'duplicatePolicy',
    'recalculateBalances',
    'adjustBalance',
    'createRequest',
    'updateRequest',
    'submitRequest',
    'cancelRequest',
    'withdrawRequest',
    'checkConflicts',
    'calculateDays',
    'approveRequest',
    'rejectRequest',
    'delegateApproval',
    'markAsRead',
    'markAllAsRead',
  ].map((name) => [name, mock<(...args: unknown[]) => Promise<unknown>>()])
);

const success = mock<(title: string, options?: unknown) => void>();
const failure = mock<(title: string, options?: unknown) => void>();

mock.module('@tornotron/echno-core/leave/services', () => ({
  leaveService: service,
}));
mock.module('@/lib/styles/toast-styles', () => ({
  toast: { success, error: failure, info: () => {}, warning: () => {} },
}));

const hooks = await import('./use-leave-mutations');

afterAll(() => {
  mock.module('@tornotron/echno-core/leave/services', () => savedServices);
  mock.module('@/lib/styles/toast-styles', () => savedToast);
});

beforeEach(() => {
  for (const fn of Object.values(service)) {
    fn.mockReset();
    fn.mockResolvedValue(undefined);
  }
  success.mockClear();
  failure.mockClear();
});

type Hook = () => unknown;

async function mutate(hook: Hook, variables: unknown, client: QueryClient) {
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client }, children);
  const { result } = renderHook(hook, { wrapper });
  let answer: unknown;
  await act(async () => {
    answer = await (
      result.current as { mutateAsync: (v: unknown) => Promise<unknown> }
    ).mutateAsync(variables);
  });
  return answer;
}

const data = (client: QueryClient, key: QueryKey) =>
  client.getQueryData(key) as unknown;

const keys: Record<string, QueryKey> = {
  policy: leaveKeys.policy(1),
  policies: leaveKeys.policies(),
  employeePolicies: leaveKeys.policiesByEmployee(2),
  balances: leaveKeys.employeeBalances(2),
  otherBalances: leaveKeys.employeeBalances(3),
  summary: leaveKeys.employeeBalanceSummary(2),
  policyBalance: leaveKeys.employeePolicyBalance(2, 1),
  transactions: leaveKeys.transactions(2),
  request: leaveKeys.request(5),
  mine: leaveKeys.employeeRequests(2),
  organization: leaveKeys.organizationRequests(),
  pending: leaveKeys.pendingApprovals(9),
  pendingCount: leaveKeys.pendingApprovalsCount(9),
  delegatePending: leaveKeys.pendingApprovals(11),
  history: leaveKeys.approvalHistory(5),
  chain: leaveKeys.approvalChain(5),
  calendar: leaveKeys.organizationCalendar(1, '2026-01-01', '2026-01-31'),
};

function seeded(value: unknown = 'seeded') {
  const client = new QueryClient();
  for (const key of Object.values(keys)) client.setQueryData(key, value);
  return client;
}

const invalidated = (client: QueryClient, of = keys) =>
  Object.entries(of)
    .filter(([, key]) => client.getQueryState(key)?.isInvalidated)
    .map(([label]) => label)
    .toSorted();

const labels = (...names: string[]) => names.toSorted();

const policy = (id: number, name = `policy ${id}`) => ({ id, name });
const leave = (id: number) => ({ id, employeeId: 2 });

describe('leave policies', () => {
  test.each([
    [
      'create',
      hooks.useCreateLeavePolicy,
      'createPolicy',
      { name: 'x' },
      [{ name: 'x' }],
      'Leave Policy Created',
    ],
    [
      'duplicate',
      hooks.useDuplicateLeavePolicy,
      'duplicatePolicy',
      { policyId: 1, targetOrganizationId: 4 },
      [1, 4],
      'Leave Policy Duplicated',
    ],
  ])(
    '%s refetches the policy lists instead of appending, and says so',
    async (_name, hook, method, variables, args, title) => {
      service[method]!.mockResolvedValue(policy(8));
      const client = new QueryClient();
      client.setQueryData(leaveKeys.policies(), [policy(1)]);
      client.setQueryData(leaveKeys.policiesByEmployee(2), [policy(1)]);

      await mutate(hook, variables, client);

      expect(service[method]!.mock.calls).toEqual([args]);
      expect(data(client, leaveKeys.policies())).toEqual([policy(1)]);
      expect(
        invalidated(client, {
          policies: leaveKeys.policies(),
          employeePolicies: leaveKeys.policiesByEmployee(2),
          policy: leaveKeys.policy(8),
        })
      ).toEqual(labels('employeePolicies', 'policies'));
      expect(data(client, leaveKeys.policy(8))).toEqual(policy(8));
      expect(success.mock.calls[0]![0]).toBe(title);
    }
  );

  test.each([
    ['create', hooks.useCreateLeavePolicy, 'createPolicy', { name: 'x' }],
    [
      'duplicate',
      hooks.useDuplicateLeavePolicy,
      'duplicatePolicy',
      { policyId: 1, targetOrganizationId: 4 },
    ],
  ])(
    '%s does not fill a list that was never loaded',
    async (_name, hook, method, variables) => {
      service[method]!.mockResolvedValue(policy(8));
      const client = new QueryClient();

      await mutate(hook, variables, client);

      expect(data(client, leaveKeys.policies())).toBeUndefined();
    }
  );

  test.each([
    [
      'update',
      hooks.useUpdateLeavePolicy,
      'updatePolicy',
      { policyId: 1, updates: {} },
    ],
    ['activate', hooks.useActivateLeavePolicy, 'activatePolicy', 1],
  ])(
    '%s patches the policy in every list',
    async (_name, hook, method, variables) => {
      service[method]!.mockResolvedValue(policy(1, 'renamed'));
      const client = new QueryClient();
      client.setQueryData(leaveKeys.policies(), [policy(1), policy(2)]);
      client.setQueryData(leaveKeys.policiesByEmployee(2), [policy(1)]);

      await mutate(hook, variables, client);

      expect(data(client, leaveKeys.policies())).toEqual([
        policy(1, 'renamed'),
        policy(2),
      ]);
      expect(data(client, leaveKeys.policiesByEmployee(2))).toEqual([
        policy(1, 'renamed'),
      ]);
      expect(success).toHaveBeenCalledTimes(1);
    }
  );

  test('activate refetches the lists when the answer is only an acknowledgement', async () => {
    service.activatePolicy!.mockResolvedValue({ message: 'ok' });
    const client = seeded();

    await mutate(hooks.useActivateLeavePolicy, 1, client);

    expect(invalidated(client)).toEqual(
      labels('policy', 'policies', 'employeePolicies')
    );
  });

  test('delete removes the policy from the lists and the cache', async () => {
    const client = new QueryClient();
    client.setQueryData(leaveKeys.policy(1), policy(1));
    client.setQueryData(leaveKeys.policies(), [policy(1), policy(2)]);

    await mutate(hooks.useDeleteLeavePolicy, 1, client);

    expect(client.getQueryState(leaveKeys.policy(1))).toBeUndefined();
    expect(data(client, leaveKeys.policies())).toEqual([policy(2)]);
    expect(success.mock.calls[0]![0]).toBe('Leave Policy Deleted');
  });
});

describe('leave balances', () => {
  test('recalculation refetches that employee only', async () => {
    const client = seeded();

    await mutate(hooks.useRecalculateBalances, 2, client);

    expect(invalidated(client)).toEqual(
      labels('balances', 'summary', 'policyBalance', 'transactions')
    );
    expect(success.mock.calls[0]![0]).toBe('Balances Recalculated');
  });

  test('an adjustment refetches the balances and ledger of the employee it adjusted', async () => {
    // The backend answers with a LeaveTransactionDto, which names no policy.
    service.adjustBalance!.mockResolvedValue({
      id: 5031,
      leaveBalanceId: 88,
      leaveTypeName: 'Casual Leave',
      transactionType: 'ADJUSTMENT',
      days: 1,
      balanceBefore: 3,
      balanceAfter: 4,
      reason: 'Carry-over correction',
      transactionDate: new Date('2026-12-26'),
      createdById: 1,
    });
    const client = seeded();

    await mutate(
      hooks.useAdjustBalance,
      {
        employeeId: 2,
        leavePolicyId: 1,
        days: 1,
        reason: 'Carry-over correction',
        adjustedById: 1,
      },
      client
    );

    expect(invalidated(client)).toEqual(
      labels('balances', 'summary', 'policyBalance', 'transactions')
    );
    expect(success.mock.calls[0]![0]).toBe('Balance Adjusted');
  });

  test.each([
    ['a recalculation', hooks.useRecalculateBalances, 'recalculateBalances', 2],
    [
      'an adjustment',
      hooks.useAdjustBalance,
      'adjustBalance',
      { employeeId: 2 },
    ],
  ])(
    '%s refetches balances cached for a year',
    async (_name, hook, method, variables) => {
      service[method]!.mockResolvedValue({
        id: 5031,
        leaveBalanceId: 88,
        transactionType: 'ADJUSTMENT',
      });
      const yearly = {
        balances: leaveKeys.employeeBalances(2, 2026),
        summary: leaveKeys.employeeBalanceSummary(2, 2026),
      };
      const client = new QueryClient();
      for (const key of Object.values(yearly)) client.setQueryData(key, []);

      await mutate(hook, variables, client);

      expect(invalidated(client, yearly)).toEqual(['balances', 'summary']);
    }
  );
});

describe('leave requests', () => {
  test('a new request refetches the lists, not the approver queues', async () => {
    service.createRequest!.mockResolvedValue(leave(6));
    const client = new QueryClient();
    client.setQueryData(leaveKeys.employeeRequests(2), [leave(5)]);
    client.setQueryData(leaveKeys.pendingApprovals(9), [leave(5)]);
    client.setQueryData(leaveKeys.pendingApprovalsCount(9), 1);
    client.setQueryData(leaveKeys.employeeBalances(2), []);

    await mutate(hooks.useCreateLeaveRequest, {}, client);

    expect(
      client.getQueryState(leaveKeys.employeeRequests(2))?.isInvalidated
    ).toBe(true);
    expect(data(client, leaveKeys.pendingApprovals(9))).toEqual([leave(5)]);
    expect(
      client.getQueryState(leaveKeys.pendingApprovals(9))?.isInvalidated
    ).toBe(false);
    expect(data(client, leaveKeys.pendingApprovalsCount(9))).toBe(1);
    expect(data(client, leaveKeys.request(6))).toEqual(leave(6));
    expect(
      client.getQueryState(leaveKeys.employeeBalances(2))?.isInvalidated
    ).toBe(true);
    expect(success.mock.calls[0]![0]).toBe('Leave Request Created');
  });

  test("a new request stays out of another employee's list", async () => {
    service.createRequest!.mockResolvedValue(leave(6));
    const client = new QueryClient();
    client.setQueryData(leaveKeys.employeeRequests(3), []);
    const approved = leaveKeys.employeeRequestsByStatus(2, 'APPROVED' as never);
    client.setQueryData(approved, []);

    await mutate(hooks.useCreateLeaveRequest, {}, client);

    expect(data(client, leaveKeys.employeeRequests(3))).toEqual([]);
    expect(data(client, approved)).toEqual([]);
  });

  test('an update patches the request in place', async () => {
    const updated = { ...leave(5), reason: 'changed' };
    service.updateRequest!.mockResolvedValue(updated);
    const client = new QueryClient();
    client.setQueryData(leaveKeys.employeeRequests(2), [leave(5), leave(6)]);

    await mutate(
      hooks.useUpdateLeaveRequest,
      { requestId: 5, employeeId: 2, dto: {} },
      client
    );

    expect(service.updateRequest!.mock.calls).toEqual([[5, 2, {}]]);
    expect(data(client, leaveKeys.employeeRequests(2))).toEqual([
      updated,
      leave(6),
    ]);
    expect(data(client, leaveKeys.request(5))).toEqual(updated);
    expect(success.mock.calls[0]![0]).toBe('Leave Request Updated');
  });

  test('a submission refetches every request view and the balances', async () => {
    service.submitRequest!.mockResolvedValue(leave(5));
    const client = seeded([]);

    await mutate(
      hooks.useSubmitLeaveRequest,
      { employeeId: 2, requestId: 5 },
      client
    );

    expect(service.submitRequest!.mock.calls).toEqual([[2, 5]]);
    expect(invalidated(client)).toEqual(
      labels(
        'balances',
        'summary',
        'policyBalance',
        'request',
        'mine',
        'organization',
        'pending',
        'pendingCount',
        'delegatePending'
      )
    );
    expect(success.mock.calls[0]![0]).toBe('Leave Request Submitted');
  });

  test.each([
    [
      'a cancellation',
      hooks.useCancelLeaveRequest,
      'cancelRequest',
      [5, 2, undefined],
      [
        'balances',
        'summary',
        'policyBalance',
        'request',
        'mine',
        'organization',
      ],
      'Leave Request Cancelled',
    ],
    [
      'a withdrawal',
      hooks.useWithdrawLeaveRequest,
      'withdrawRequest',
      [5, 2],
      [
        'balances',
        'summary',
        'policyBalance',
        'request',
        'mine',
        'organization',
        'pending',
        'pendingCount',
        'delegatePending',
      ],
      'Leave Request Withdrawn',
    ],
  ])(
    '%s refetches the request, lists and balances',
    async (_name, hook, method, args, stale, title) => {
      const client = seeded();

      await mutate(hook, { requestId: 5, employeeId: 2 }, client);

      expect(service[method]!.mock.calls).toEqual([args]);
      expect(invalidated(client)).toEqual(labels(...stale));
      expect(success.mock.calls[0]![0]).toBe(title);
    }
  );

  test.each([
    [
      'the conflict check',
      hooks.useCheckConflicts,
      'checkConflicts',
      { employeeId: 2, startDate: 'a', endDate: 'b' },
      [2, 'a', 'b'],
    ],
    [
      'the day count',
      hooks.useCalculateDays,
      'calculateDays',
      { days: 1 },
      [{ days: 1 }],
    ],
  ])(
    '%s returns the answer without a toast or a cache change',
    async (_name, hook, method, variables, args) => {
      service[method]!.mockResolvedValue('answer');
      const client = seeded();

      expect(await mutate(hook, variables, client)).toBe('answer');
      expect(service[method]!.mock.calls).toEqual([args]);
      expect(invalidated(client)).toEqual([]);
      expect(success).not.toHaveBeenCalled();
    }
  );
});

describe('leave decisions', () => {
  test.each([
    [
      'approving',
      hooks.useApproveLeaveRequest,
      'approveRequest',
      'Leave Request Approved',
    ],
    [
      'rejecting',
      hooks.useRejectLeaveRequest,
      'rejectRequest',
      'Leave Request Rejected',
    ],
    [
      'delegating',
      hooks.useDelegateApproval,
      'delegateApproval',
      'Approval Delegated',
    ],
  ])(
    '%s refetches the request and its history',
    async (_name, hook, method, title) => {
      const client = seeded([]);

      await mutate(hook, { requestId: 5, approverId: 9, dto: {} }, client);

      expect(service[method]!.mock.calls).toEqual([[5, {}]]);
      expect(invalidated(client)).toEqual(
        expect.arrayContaining(['chain', 'history', 'request'])
      );
      expect(invalidated(client)).not.toContain('delegatePending');
      expect(success.mock.calls[0]![0]).toBe(title);
    }
  );

  test.each([
    ['approving', hooks.useApproveLeaveRequest],
    ['rejecting', hooks.useRejectLeaveRequest],
    ['delegating', hooks.useDelegateApproval],
  ])(
    '%s refetches the employee and organization lists',
    async (_name, hook) => {
      const client = seeded([]);

      await mutate(hook, { requestId: 5, approverId: 9, dto: {} }, client);

      expect(invalidated(client)).toEqual(
        expect.arrayContaining(['mine', 'organization'])
      );
    }
  );

  test('a delegation refetches the delegate queue', async () => {
    const client = seeded([]);

    await mutate(
      hooks.useDelegateApproval,
      { requestId: 5, approverId: 9, dto: { delegateToId: 11 } },
      client
    );

    expect(invalidated(client)).toEqual(
      labels(
        'chain',
        'delegatePending',
        'history',
        'mine',
        'organization',
        'request'
      )
    );
  });

  test.each([
    ['approving', hooks.useApproveLeaveRequest],
    ['rejecting', hooks.useRejectLeaveRequest],
    ['delegating', hooks.useDelegateApproval],
  ])('%s makes a mounted list fetch again', async (_name, hook) => {
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children);
    const mine = mock(async () => [leave(5)]);
    const organization = mock(async () => [leave(5)]);
    const lists = renderHook(
      () => [
        useQuery({
          queryKey: leaveKeys.employeeRequests(2),
          queryFn: mine,
        }),
        useQuery({
          queryKey: leaveKeys.organizationRequests(),
          queryFn: organization,
        }),
      ],
      { wrapper }
    );
    await waitFor(() =>
      expect(lists.result.current.every((q) => q.isSuccess)).toBe(true)
    );

    await mutate(hook, { requestId: 5, approverId: 9, dto: {} }, client);

    await waitFor(() => {
      expect(mine).toHaveBeenCalledTimes(2);
      expect(organization).toHaveBeenCalledTimes(2);
    });
    lists.unmount();
  });
});

describe('notifications', () => {
  const notes = [
    { id: 1, isRead: false },
    { id: 2, isRead: false },
  ];

  function inbox() {
    const client = new QueryClient();
    client.setQueryData(leaveKeys.unreadNotifications(2), notes);
    client.setQueryData(leaveKeys.unreadCount(2), 2);
    client.setQueryData(leaveKeys.employeeNotifications(2, 0, 10), notes);
    client.setQueryData(leaveKeys.employeeNotifications(3, 0, 10), notes);
    return client;
  }

  test('reading one patches the unread list, the count and the full list', async () => {
    const client = inbox();

    await mutate(
      hooks.useMarkNotificationAsRead,
      { notificationId: 1, employeeId: 2 },
      client
    );

    expect(service.markAsRead!.mock.calls).toEqual([[1]]);
    expect(data(client, leaveKeys.unreadNotifications(2))).toEqual([notes[1]]);
    expect(data(client, leaveKeys.unreadCount(2))).toBe(1);
    expect(data(client, leaveKeys.employeeNotifications(2, 0, 10))).toEqual([
      { id: 1, isRead: true },
      notes[1],
    ]);
  });

  test('reading all clears that employee and nobody else', async () => {
    const client = inbox();

    await mutate(hooks.useMarkAllNotificationsAsRead, 2, client);

    expect(service.markAllAsRead!.mock.calls).toEqual([[2]]);
    expect(data(client, leaveKeys.unreadNotifications(2))).toEqual([]);
    expect(data(client, leaveKeys.unreadCount(2))).toBe(0);
    expect(data(client, leaveKeys.employeeNotifications(2, 0, 10))).toEqual([
      { id: 1, isRead: true },
      { id: 2, isRead: true },
    ]);
    expect(data(client, leaveKeys.employeeNotifications(3, 0, 10))).toEqual(
      notes
    );
  });
});

describe('a refused leave write', () => {
  const decision = { requestId: 5, approverId: 9, dto: {} };
  const own = { requestId: 5, employeeId: 2 };
  const reread = ['pending', 'pendingCount', 'request'];

  test.each([
    ['createPolicy', hooks.useCreateLeavePolicy, {}, 'Create Leave Policy', []],
    [
      'updatePolicy',
      hooks.useUpdateLeavePolicy,
      { policyId: 1, updates: {} },
      'Update Leave Policy',
      [],
    ],
    ['deletePolicy', hooks.useDeleteLeavePolicy, 1, 'Delete Leave Policy', []],
    [
      'activatePolicy',
      hooks.useActivateLeavePolicy,
      1,
      'Activate Leave Policy',
      [],
    ],
    [
      'duplicatePolicy',
      hooks.useDuplicateLeavePolicy,
      { policyId: 1, targetOrganizationId: 4 },
      'Duplicate Leave Policy',
      [],
    ],
    [
      'recalculateBalances',
      hooks.useRecalculateBalances,
      2,
      'Recalculate Balances',
      [],
    ],
    ['adjustBalance', hooks.useAdjustBalance, {}, 'Adjust Balance', []],
    [
      'createRequest',
      hooks.useCreateLeaveRequest,
      {},
      'Create Leave Request',
      [],
    ],
    [
      'updateRequest',
      hooks.useUpdateLeaveRequest,
      { ...own, dto: {} },
      'Update Leave Request',
      [],
    ],
    [
      'submitRequest',
      hooks.useSubmitLeaveRequest,
      own,
      'Submit Leave Request',
      [],
    ],
    [
      'cancelRequest',
      hooks.useCancelLeaveRequest,
      own,
      'Cancel Leave Request',
      [],
    ],
    [
      'withdrawRequest',
      hooks.useWithdrawLeaveRequest,
      own,
      'Withdraw Leave Request',
      ['request'],
    ],
    [
      'approveRequest',
      hooks.useApproveLeaveRequest,
      decision,
      'Approve Leave Request',
      reread,
    ],
    [
      'rejectRequest',
      hooks.useRejectLeaveRequest,
      decision,
      'Reject Leave Request',
      reread,
    ],
    [
      'delegateApproval',
      hooks.useDelegateApproval,
      decision,
      'Delegate Approval',
      reread,
    ],
  ])(
    '%s reports the reason and keeps the cached data',
    async (method, hook, variables, action, stale) => {
      const refusal = new Error('Refused by the server');
      service[method]!.mockRejectedValue(refusal);
      const client = seeded();

      await expect(mutate(hook, variables, client)).rejects.toBe(refusal);

      expect(failure.mock.calls).toEqual([
        [`Failed to ${action}`, { description: 'Refused by the server' }],
      ]);
      expect(success).not.toHaveBeenCalled();
      expect(invalidated(client)).toEqual(stale);
      for (const key of Object.values(keys)) {
        expect(data(client, key)).toBe('seeded');
      }
    }
  );
});
