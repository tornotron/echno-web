import { describe, expect, it } from 'bun:test';
import {
  parseEarnedLeaveSettings,
  parseLeaveBalance,
  parseLeaveEncashment,
} from '@tornotron/echno-core/leave/types';
import {
  encashmentDaysError,
  findEarnedLeaveBalance,
  formToSettingsRequest,
  formatAccrualRate,
  formatDayFigure,
  formatMonthOf,
  formatPeriod,
  hasPendingEncashment,
  settingsToForm,
} from './earned-leave';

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

describe('formatting', () => {
  it('keeps quarter days the accrual can credit', () => {
    expect(formatDayFigure(0.25)).toBe('0.25');
    expect(formatDayFigure(21.5)).toBe('21.5');
    expect(formatDayFigure(1.000_000_1)).toBe('1');
  });

  it('names a month', () => {
    expect(formatPeriod(2027, 1)).toBe('Jan 2027');
    expect(formatMonthOf('2027-03-01')).toBe('Mar 2027');
    expect(formatMonthOf(undefined)).toBe('');
  });

  it('reads a rate in words', () => {
    expect(formatAccrualRate(0.5, 20)).toBe(
      '0.5 days for every 20 days worked'
    );
    expect(formatAccrualRate(1, 1)).toBe('1 day for every 1 day worked');
  });
});

describe('finding the Earned Leave balance', () => {
  const balances = [
    parseLeaveBalance({
      id: 1,
      employeeId: 7,
      leavePolicyId: 2,
      availableBalance: 4,
    }),
    parseLeaveBalance({
      id: 2,
      employeeId: 7,
      leavePolicyId: 3,
      availableBalance: 38,
    }),
  ];

  it('picks the balance under the Earned Leave policy', () => {
    expect(findEarnedLeaveBalance(balances, 3)?.availableBalance).toBe(38);
  });

  it('finds nothing without a policy or a matching balance', () => {
    expect(findEarnedLeaveBalance(balances, undefined)).toBeUndefined();
    expect(findEarnedLeaveBalance(balances, 9)).toBeUndefined();
    expect(findEarnedLeaveBalance(undefined, 3)).toBeUndefined();
  });
});

const request = (status: string) =>
  parseLeaveEncashment({ id: status, employeeId: 7, leavePolicyId: 3, status });

describe('a pending request', () => {
  it('is found among decided ones', () => {
    expect(
      hasPendingEncashment([request('APPROVED'), request('PENDING')])
    ).toBe(true);
    expect(
      hasPendingEncashment([request('REJECTED'), request('CANCELLED')])
    ).toBe(false);
    expect(hasPendingEncashment(undefined)).toBe(false);
  });
});

describe('the settings form', () => {
  it('round-trips saved settings, a missing cap as blank', () => {
    const form = settingsToForm(settings);
    expect(form.encashmentMaxDaysPerRequest).toBe('');
    expect(formToSettingsRequest(form).request).toEqual({
      leavePolicyId: 3,
      accrualEnabled: true,
      accrualDays: 0.5,
      accrualPerDaysWorked: 20,
      encashmentEnabled: true,
      encashmentThreshold: 36,
      encashmentMaxDaysPerRequest: null,
    });
  });

  it('sends a cap that is set', () => {
    const form = {
      ...settingsToForm(settings),
      encashmentMaxDaysPerRequest: '10.5',
    };
    expect(
      formToSettingsRequest(form).request?.encashmentMaxDaysPerRequest
    ).toBe(10.5);
  });

  it('needs a policy while accrual or encashment is on', () => {
    const form = { ...settingsToForm(settings), leavePolicyId: '' };
    expect(formToSettingsRequest(form).error).toContain('leave policy');
    const off = { ...form, accrualEnabled: false, encashmentEnabled: false };
    expect(formToSettingsRequest(off).request?.leavePolicyId).toBeNull();
  });

  it.each([
    ['accrualDays', '0.1', 'between 0.25 and 31'],
    ['accrualDays', '', 'between 0.25 and 31'],
    ['accrualPerDaysWorked', '2.5', 'whole number'],
    ['accrualPerDaysWorked', '0', 'whole number'],
    ['encashmentThreshold', '-1', 'threshold'],
    ['encashmentMaxDaysPerRequest', '2.3', 'half days'],
    ['encashmentMaxDaysPerRequest', '0', 'half days'],
  ] as const)('refuses %s = %p', (field, value, message) => {
    const form = { ...settingsToForm(settings), [field]: value };
    expect(formToSettingsRequest(form).error).toContain(message);
  });
});

describe('the days asked for', () => {
  it('accepts whole and half days within the limit', () => {
    expect(encashmentDaysError('10', 10)).toBeUndefined();
    expect(encashmentDaysError('2.5', 10)).toBeUndefined();
  });

  it.each([
    ['', 'Enter the days'],
    ['0', 'at least half a day'],
    ['1.25', 'whole or half days'],
    ['11', 'at most 10 days'],
  ])('refuses %p', (raw, message) => {
    expect(encashmentDaysError(raw, 10)).toContain(message);
  });
});
