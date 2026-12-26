/**
 * What the screen holds after a leave write succeeds: the approver's queue and
 * count, and the employee's balances.
 */
import { afterAll, describe, expect, mock, test } from 'bun:test';
import { createElement, type ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import {
  QueryClient,
  QueryClientProvider,
  type QueryKey,
} from '@tanstack/react-query';
import * as realServices from '@tornotron/echno-core/leave/services';
import * as realToast from '@/lib/styles/toast-styles';
import { leaveKeys } from '@tornotron/echno-core/leave/hooks/keys';

// Module mocks outlive this file, so both are put back afterwards.
const savedServices = { ...realServices };
const savedToast = { ...realToast };
const nothing = async () => {};
// What adjustBalance resolves to: the posted transaction, which names no policy.
const transaction = {
  id: 5031,
  leaveBalanceId: 88,
  transactionType: 'ADJUSTMENT',
};
mock.module('@tornotron/echno-core/leave/services', () => ({
  leaveService: {
    approveRequest: nothing,
    rejectRequest: nothing,
    delegateApproval: nothing,
    cancelRequest: nothing,
    adjustBalance: async () => transaction,
    recalculateBalances: nothing,
  },
}));
mock.module('@/lib/styles/toast-styles', () => ({
  toast: {
    success: () => {},
    error: () => {},
    info: () => {},
    warning: () => {},
  },
}));

const hooks = await import('./use-leave-mutations');

afterAll(() => {
  mock.module('@tornotron/echno-core/leave/services', () => savedServices);
  mock.module('@/lib/styles/toast-styles', () => savedToast);
});

const APPROVER = 12;
const DELEGATE = 20;

async function run(
  hook: () => unknown,
  vars: unknown,
  seed: [QueryKey, unknown][]
) {
  const client = new QueryClient();
  for (const [key, value] of seed) client.setQueryData(key, value);
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client }, children);
  const { result } = renderHook(hook, { wrapper });
  await act(async () => {
    await (
      result.current as { mutateAsync: (v: unknown) => Promise<unknown> }
    ).mutateAsync(vars);
  });
  return client;
}

const stale = (client: QueryClient, key: QueryKey) =>
  client.getQueryState(key)?.isInvalidated;

const queue: [QueryKey, unknown][] = [
  [leaveKeys.pendingApprovals(APPROVER), [{ id: 88 }, { id: 89 }]],
  [leaveKeys.pendingApprovalsCount(APPROVER), 2],
  [leaveKeys.employeeBalances(12), []],
];

describe('a decided request leaves the queue', () => {
  test.each([
    ['approve', hooks.useApproveLeaveRequest],
    ['reject', hooks.useRejectLeaveRequest],
  ])('%s', async (_name, hook) => {
    const client = await run(
      hook,
      { requestId: 88, approverId: APPROVER, dto: {} },
      queue
    );
    expect(
      client.getQueryData(leaveKeys.pendingApprovals(APPROVER)) as unknown
    ).toEqual([{ id: 89 }]);
    expect(
      client.getQueryData(leaveKeys.pendingApprovalsCount(APPROVER)) as unknown
    ).toBe(1);
    expect(stale(client, leaveKeys.employeeBalances(12))).toBe(true);
  });

  test('delegation moves the count to the new approver', async () => {
    const client = await run(
      hooks.useDelegateApproval,
      { requestId: 88, approverId: APPROVER, dto: { delegateToId: DELEGATE } },
      [...queue, [leaveKeys.pendingApprovalsCount(DELEGATE), 0]]
    );
    expect(
      client.getQueryData(leaveKeys.pendingApprovalsCount(APPROVER)) as unknown
    ).toBe(1);
    expect(
      client.getQueryData(leaveKeys.pendingApprovalsCount(DELEGATE)) as unknown
    ).toBe(1);
  });

  test('a count never goes below zero', async () => {
    const client = await run(
      hooks.useApproveLeaveRequest,
      { requestId: 88, approverId: APPROVER, dto: {} },
      [[leaveKeys.pendingApprovalsCount(APPROVER), 0]]
    );
    expect(
      client.getQueryData(leaveKeys.pendingApprovalsCount(APPROVER)) as unknown
    ).toBe(0);
  });
});

describe('balance changes are refetched', () => {
  const seeded: [QueryKey, unknown][] = [
    [leaveKeys.employeeBalances(12), []],
    [leaveKeys.employeeBalanceSummary(12), {}],
    [leaveKeys.transactions(12), []],
  ];

  test.each([
    ['an adjustment', hooks.useAdjustBalance, { employeeId: 12 }],
    ['a recalculation', hooks.useRecalculateBalances, 12],
  ])('after %s', async (_name, hook, vars) => {
    const client = await run(hook, vars, seeded);
    expect(seeded.map(([key]) => stale(client, key))).toEqual([
      true,
      true,
      true,
    ]);
  });

  test('after a cancellation', async () => {
    const client = await run(
      hooks.useCancelLeaveRequest,
      { requestId: 88, employeeId: 12 },
      seeded.slice(0, 1)
    );
    expect(stale(client, leaveKeys.employeeBalances(12))).toBe(true);
  });
});
