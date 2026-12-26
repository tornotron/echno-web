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
  policy(3, 'SL', {
    carryForwardLimit: 7.5,
    carryForwardExpiryMonths: 6,
    maxDaysPerRequest: 4,
    advanceNoticeDays: 1,
    description: 'Sick days',
    requiresAttachment: true,
    supportingDocumentNote: 'Medical certificate',
  }),
];

const update = mock((_variables: { policyId: number; updates: object }) => {});
const create = mock((_dto: object) => {});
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
  useCreateLeavePolicy: () => ({ mutate: create, isPending: false }),
  useUpdateLeavePolicy: () => ({ mutate: update, isPending: false }),
  useDeleteLeavePolicy: idle,
  useActivateLeavePolicy: idle,
}));

const { LeavePoliciesManager } = await import('./leave-policies-manager');

afterEach(() => {
  cleanup();
  update.mockClear();
  create.mockClear();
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
    input,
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

  test('saving an untouched policy sends no field, so nothing is invented', () => {
    const form = edit(0);
    expect(form.limit.value).toBe('');
    expect(form.expiry.value).toBe('');
    expect(form.input('Max Days per Request').value).toBe('');
    form.save();
    expect(form.sent()).toEqual({});
  });

  test('shows a limit of zero as zero and leaves it alone', () => {
    const form = edit(1);
    expect(form.limit.value).toBe('0');
    fireEvent.change(form.input('Code *'), { target: { value: 'CL2' } });
    form.save();
    expect(form.sent()).toEqual({ leaveTypeCode: 'CL2' });
  });

  test('clearing a maximum, a description and a notice period sends null', () => {
    const form = edit(2);
    const clear = (label: string) =>
      fireEvent.change(form.input(label), { target: { value: '' } });
    clear('Max Days per Request');
    clear('Description');
    clear('Advance Notice (days)');
    form.save();
    expect(form.sent()).toEqual({
      maxDaysPerRequest: null,
      description: null,
      advanceNoticeDays: null,
    });
  });

  test('withholds Save while the name is blank, as the column is NOT NULL', () => {
    const form = edit(2);
    fireEvent.change(form.input('Leave Type Name *'), {
      target: { value: '   ' },
    });
    expect(form.getByText('Update Policy').closest('button')).toBeDisabled();
    form.save();
    expect(update).not.toHaveBeenCalled();
  });

  test('clearing the supporting document note sends null, renaming sends the name', () => {
    const form = edit(2);
    fireEvent.change(form.input('Leave Type Name *'), {
      target: { value: 'Sick leave' },
    });
    fireEvent.change(form.input('Supporting Document'), {
      target: { value: '' },
    });
    form.save();
    expect(form.sent()).toEqual({
      leaveTypeName: 'Sick leave',
      supportingDocumentNote: null,
    });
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

  test('creates a policy with the typed values, omitting empty carry forward', () => {
    const view = render(<LeavePoliciesManager organizationId={1} />);
    fireEvent.click(view.getByText('Add Policy'));
    const type = (label: string, value: string) =>
      fireEvent.change(view.getByLabelText(label), { target: { value } });

    type('Leave Type Name *', 'Earned Leave');
    type('Code *', 'EL');
    type('Description', 'Yearly');
    type('Annual Quota (days) *', '18');
    type('Accrual Rate (per month)', '1.5');
    type('Carry Forward Limit (days)', '');
    type('Carry Forward Expiry (months)', '');
    expect(
      (view.getByLabelText('Max Days per Request') as HTMLInputElement).value
    ).toBe('');
    type('Min Days per Request', '1');
    type('Max Days per Request', '10');
    type('Advance Notice (days)', '7');
    type('Minimum Service (months)', '6');
    fireEvent.click(view.getByLabelText('Allow Half-Day Leave'));
    fireEvent.click(view.getByLabelText('Paid Leave'));
    fireEvent.click(view.getByLabelText('Requires Attachment'));
    type('Supporting Document', 'Certificate');
    fireEvent.click(view.getByText('Create Policy'));

    const sent = create.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(sent).toMatchObject({
      organizationId: 1,
      leaveTypeCode: 'EL',
      annualQuota: 18,
      minServiceMonths: 6,
      supportingDocumentNote: 'Certificate',
    });
    expect(sent.carryForwardLimit).toBeUndefined();
    expect(sent.carryForwardExpiryMonths).toBeUndefined();
    expect(sent).not.toHaveProperty('attachmentRequiredAfterDays');
  });
});

describe('LeavePoliciesManager code', () => {
  test('is fixed when editing a policy, and the form says so', () => {
    const form = edit(0);
    expect(form.input('Code *').readOnly).toBe(true);
    expect(
      form.queryByText('The code is fixed once the policy is created.') !== null
    ).toBe(true);
  });

  test('is typed when creating one', () => {
    const view = render(<LeavePoliciesManager organizationId={1} />);
    fireEvent.click(view.getByText('Add Policy'));
    const code = view.getByLabelText('Code *') as HTMLInputElement;
    expect(code.readOnly).toBe(false);
    expect(
      view.queryByText('The code is fixed once the policy is created.')
    ).toBeNull();
  });
});
