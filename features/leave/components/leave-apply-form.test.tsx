/**
 * The leave form's overlap warning, fed by the conflict check's real reply: a
 * bare array of dates.
 */
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  spyOn,
  test,
} from 'bun:test';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { api } from '@tornotron/echno-core';
import {
  LeaveStatus,
  type LeavePolicy,
  type LeaveRequest,
} from '@tornotron/echno-core/leave/types';

mock.module('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, back: () => {} }),
}));

const { LeaveApplyForm } = await import('./leave-apply-form');

let conflicts: string[] = [];
let restore: (() => void)[] = [];

beforeEach(() => {
  const get = spyOn(api, 'get').mockImplementation(
    (async () => conflicts) as never
  );
  const post = spyOn(api, 'post').mockImplementation((async () => ({
    totalDays: 3,
  })) as never);
  restore = [() => get.mockRestore(), () => post.mockRestore()];
});

afterEach(() => {
  cleanup();
  for (const undo of restore) undo();
});

function show(existingRequest?: LeaveRequest, policies: LeavePolicy[] = []) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <LeaveApplyForm
        employeeId={4}
        policies={policies}
        balanceSummary={undefined}
        existingRequest={existingRequest}
        isEditMode={!!existingRequest}
        editRequestId={existingRequest ? '5' : null}
        initialDate="2026-12-01"
      />
    </QueryClientProvider>
  );
}

const draft = {
  id: 5,
  leavePolicyId: 1,
  startDate: new Date(2026, 11, 1),
  endDate: new Date(2026, 11, 3),
  status: LeaveStatus.DRAFT,
} as LeaveRequest;

describe('LeaveApplyForm conflicts', () => {
  test('names the dates already covered by other leave', async () => {
    conflicts = ['2026-12-01'];
    const view = show();

    expect(
      await view.findByText('You already have leave on 1 Dec 2026')
    ).toBeTruthy();
  });

  test('shortens a long list', async () => {
    conflicts = [1, 2, 3, 4, 5, 6, 7].map((day) => `2026-12-0${day}`);
    const view = show();

    expect(await view.findByText(/5 Dec 2026 and 2 more$/)).toBeTruthy();
  });

  test('does not count the edited request against itself', async () => {
    conflicts = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05'];
    const view = show(draft);

    expect(
      await view.findByText('You already have leave on 5 Dec 2026')
    ).toBeTruthy();
  });
});

const paternity = {
  id: 1,
  leaveTypeName: 'Paternity Leave',
  annualQuota: 7,
  minDaysPerRequest: 0.5,
  advanceNoticeDays: 0,
  allowHalfDay: false,
  requiresAttachment: true,
  supportingDocumentNote: 'Birth certificate',
} as LeavePolicy;

const casual = {
  ...paternity,
  leaveTypeName: 'Casual Leave',
  requiresAttachment: false,
  supportingDocumentNote: undefined,
} as LeavePolicy;

const longEnoughReason = { ...draft, reason: 'Birth of our first child' };

const submit = (view: ReturnType<typeof show>) =>
  view.getByRole('button', { name: /Submit Request/ }) as HTMLButtonElement;

describe('LeaveApplyForm proof', () => {
  test('a type that needs proof shows the proof field and holds Submit until a file is attached', async () => {
    conflicts = [];
    const view = show(longEnoughReason, [paternity]);

    expect(
      await view.findByText(
        'Attach proof to submit this request. You can still save it as a draft.'
      )
    ).toBeTruthy();
    expect(
      view.getByText(/Paternity Leave needs proof: attach Birth certificate/)
    ).toBeTruthy();
    expect(submit(view).disabled).toBe(true);

    fireEvent.change(view.getByLabelText(/Proof/), {
      target: {
        files: [new File(['%PDF'], 'birth.pdf', { type: 'application/pdf' })],
      },
    });

    expect(await view.findByText('birth.pdf')).toBeTruthy();
    expect(view.queryByText(/Attach proof to submit/)).toBeNull();
    expect(submit(view).disabled).toBe(false);
  });

  test('a file of the wrong type is not taken as proof', async () => {
    conflicts = [];
    const view = show(longEnoughReason, [paternity]);

    fireEvent.change(await view.findByLabelText(/Proof/), {
      target: { files: [new File(['x'], 'notes.txt', { type: 'text/plain' })] },
    });

    expect(view.queryByText('notes.txt')).toBeNull();
    expect(submit(view).disabled).toBe(true);
  });

  test('a type that needs no proof has no proof field', async () => {
    conflicts = [];
    const view = show(longEnoughReason, [casual]);

    await view.findByText('Policy Rules');
    expect(view.queryByLabelText(/Proof/)).toBeNull();
  });
});
