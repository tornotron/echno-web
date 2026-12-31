/**
 * The Earned Leave settings card is read-only without leave-policies:maintain,
 * shows the month accrual by days worked started from, names a bad figure
 * before saving, and saves the rules whole with a blank cap as no cap.
 */
import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render } from '@testing-library/react';
import {
  parseEarnedLeaveSettings,
  parseLeavePolicy,
} from '@tornotron/echno-core/leave/types';
import {
  LEAVE_POLICIES_MAINTAIN_ACCESS,
  type AccessConfig,
} from '@/nav/access/roles';

const originals = {
  useCan: { ...(await import('@/hooks/use-can')) },
  hooks: { ...(await import('@tornotron/echno-core/leave/hooks')) },
};

let canMaintain = true;
const save = mock((_dto: object, _options?: object) => {});

const settings = parseEarnedLeaveSettings({
  leavePolicyId: 3,
  leavePolicyName: 'Earned Leave',
  accrualEnabled: true,
  accrualDays: 0.5,
  accrualPerDaysWorked: 20,
  accrualFrom: '2027-01-01',
  encashmentEnabled: true,
  encashmentThreshold: 36,
  encashmentMaxDaysPerRequest: null,
});

mock.module('@/hooks/use-can', () => ({
  useCan: (config: AccessConfig) => ({
    allowed: config === LEAVE_POLICIES_MAINTAIN_ACCESS ? canMaintain : true,
    isLoading: false,
  }),
}));
mock.module('@tornotron/echno-core/leave/hooks', () => ({
  ...originals.hooks,
  useEarnedLeaveSettings: () => ({
    data: settings,
    isLoading: false,
    error: null,
  }),
  useAllLeavePolicies: () => ({
    data: [
      parseLeavePolicy({
        id: 3,
        organizationId: 1,
        leaveTypeCode: 'EL',
        leaveTypeName: 'Earned Leave',
      }),
    ],
  }),
  useUpdateEarnedLeaveSettings: () => ({ mutate: save, isPending: false }),
}));

const { EarnedLeaveSettingsCard } =
  await import('./earned-leave-settings-card');

afterEach(() => {
  cleanup();
  canMaintain = true;
  save.mockClear();
});

afterAll(() => {
  mock.module('@/hooks/use-can', () => originals.useCan);
  mock.module('@tornotron/echno-core/leave/hooks', () => originals.hooks);
});

const input = (view: ReturnType<typeof render>, label: string) =>
  view.getByLabelText(label) as HTMLInputElement;

describe('EarnedLeaveSettingsCard', () => {
  test('shows the saved rules and the month accrual started from', () => {
    const view = render(<EarnedLeaveSettingsCard />);
    expect(input(view, 'Days credited').value).toBe('0.5');
    expect(input(view, 'Days worked').value).toBe('20');
    expect(input(view, 'Balance needed before asking (days)').value).toBe('36');
    expect(input(view, 'Most days per request (blank for no cap)').value).toBe(
      ''
    );
    expect(view.getByText('Jan 2027')).toBeTruthy();
  });

  test('is read-only without leave-policies:maintain', () => {
    canMaintain = false;
    const view = render(<EarnedLeaveSettingsCard />);
    expect(input(view, 'Days credited').disabled).toBe(true);
    expect(view.queryByText('Save Earned Leave settings')).toBeNull();
    expect(view.container.textContent).toContain(
      'Only someone who maintains leave policies'
    );
  });

  test('names a bad figure instead of saving', () => {
    const view = render(<EarnedLeaveSettingsCard />);
    fireEvent.change(input(view, 'Most days per request (blank for no cap)'), {
      target: { value: '2.3' },
    });
    fireEvent.click(view.getByText('Save Earned Leave settings'));
    expect(save).not.toHaveBeenCalled();
    expect(view.getByText(/must be in half days/)).toBeTruthy();
  });

  test('saves the rules whole', () => {
    const view = render(<EarnedLeaveSettingsCard />);
    fireEvent.change(input(view, 'Balance needed before asking (days)'), {
      target: { value: '30' },
    });
    fireEvent.click(view.getByText('Save Earned Leave settings'));
    expect(save.mock.calls[0]![0]).toEqual({
      leavePolicyId: 3,
      accrualEnabled: true,
      accrualDays: 0.5,
      accrualPerDaysWorked: 20,
      encashmentEnabled: true,
      encashmentThreshold: 30,
      encashmentMaxDaysPerRequest: null,
    });
  });
});
