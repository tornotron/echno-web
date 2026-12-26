/**
 * A leave policy with no carry-forward limit reads as "No limit", and editing
 * it sends the absence back as null instead of turning it into a number.
 */
import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { parseLeavePolicy } from '@tornotron/echno-core/leave/types';

const originals = {
  useCan: { ...(await import('@/hooks/use-can')) },
  hooks: { ...(await import('@tornotron/echno-core/leave/hooks')) },
  mutations: { ...(await import('@/hooks/leave/use-leave-mutations')) },
};

const policy = (id: number, code: string, fields: object) =>
  parseLeavePolicy({
    id,
    organizationId: 1,
    leaveTypeCode: code,
    leaveTypeName: `${code} leave`,
    ...fields,
  });

const policies = [
  policy(1, 'EL', {
    carryForwardLimit: null,
    carryForwardExpiryMonths: null,
  }),
  policy(2, 'CL', { carryForwardLimit: 0 }),
  policy(3, 'SL', { carryForwardLimit: 7.5, carryForwardExpiryMonths: 6 }),
];

const update = mock((_variables: { policyId: number; updates: object }) => {});
const idle = () => ({ mutate: () => {}, isPending: false });

mock.module('@/hooks/use-can', () => ({
  useCan: () => ({ allowed: true, isLoading: false }),
}));
mock.module('@tornotron/echno-core/leave/hooks', () => ({
  ...originals.hooks,
  useAllLeavePolicies: () => ({ data: policies, isLoading: false }),
}));
mock.module('@/hooks/leave/use-leave-mutations', () => ({
  ...originals.mutations,
  useCreateLeavePolicy: idle,
  useUpdateLeavePolicy: () => ({ mutate: update, isPending: false }),
  useDeleteLeavePolicy: idle,
  useActivateLeavePolicy: idle,
}));

const { LeavePoliciesManager } = await import('./leave-policies-manager');

afterEach(() => {
  cleanup();
  update.mockClear();
});

afterAll(() => {
  mock.module('@/hooks/use-can', () => originals.useCan);
  mock.module('@tornotron/echno-core/leave/hooks', () => originals.hooks);
  mock.module('@/hooks/leave/use-leave-mutations', () => originals.mutations);
});

/** Opens the edit dialog of the policy at `index`, from the table view. */
function edit(index: number) {
  const view = render(<LeavePoliciesManager organizationId={1} />);
  const row = view.getAllByRole('row')[index + 1]!;
  fireEvent.click(row.querySelector('button')!);
  const input = (label: string) =>
    view.getByLabelText(label) as HTMLInputElement;
  return {
    ...view,
    limit: input('Carry Forward Limit (days)'),
    expiry: input('Carry Forward Expiry (months)'),
    save: () => fireEvent.click(view.getByText('Update Policy')),
    sent: () => update.mock.calls[0]?.[0].updates,
  };
}

describe('LeavePoliciesManager carry forward', () => {
  test('tells no limit, none and a number apart in cards and table', () => {
    const view = render(<LeavePoliciesManager organizationId={1} />);
    // Once in the card view, once in the table.
    expect(view.getAllByText('No limit')).toHaveLength(2);
    expect(view.getAllByText('None')).toHaveLength(2);
    expect(view.getAllByText('7.5 days')).toHaveLength(2);
  });

  test('saving an uncapped policy untouched keeps both values null', () => {
    const form = edit(0);
    expect(form.limit.value).toBe('');
    expect(form.expiry.value).toBe('');
    form.save();
    expect(form.sent()).toMatchObject({
      carryForwardLimit: null,
      carryForwardExpiryMonths: null,
    });
  });

  test('keeps a limit of zero as zero', () => {
    const form = edit(1);
    expect(form.limit.value).toBe('0');
    form.save();
    expect(form.sent()).toMatchObject({ carryForwardLimit: 0 });
  });

  test('clearing the fields sends null', () => {
    const form = edit(2);
    fireEvent.change(form.limit, { target: { value: '' } });
    fireEvent.change(form.expiry, { target: { value: '' } });
    form.save();
    expect(form.sent()).toMatchObject({
      carryForwardLimit: null,
      carryForwardExpiryMonths: null,
    });
  });

  test('refuses a limit off the half-day step', () => {
    const form = edit(2);
    fireEvent.change(form.limit, { target: { value: '2.3' } });
    expect(
      form.getByText('Enter 0 or more, in half-day steps.')
    ).toBeInTheDocument();
    form.save();
    expect(update).not.toHaveBeenCalled();
  });
});
