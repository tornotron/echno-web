import { describe, expect, test } from 'bun:test';
import type {
  LeaveBalance,
  LeavePolicy,
} from '@tornotron/echno-core/leave/types';
import { appliesToEveryone, summariseLeaveByType } from './leave-summary';

function balance(
  id: number,
  leavePolicyId: number,
  leaveTypeName: string,
  availableBalance: number,
  used = 0,
  pending = 0
): LeaveBalance {
  return {
    id,
    employeeId: 1,
    leavePolicyId,
    leaveTypeName,
    year: 2026,
    openingBalance: 0,
    accrued: availableBalance + used,
    used,
    pending,
    carryForwardFromPrevious: 0,
    availableBalance,
    bookableBalance: availableBalance - pending,
  } as LeaveBalance;
}

const policy = (id: number, applicableGenders: string) =>
  ({ id, applicableGenders }) as LeavePolicy;

describe('summariseLeaveByType', () => {
  test('the total is the sum of the per-type rows', () => {
    const s = summariseLeaveByType(
      [
        balance(1, 11, 'Casual', 8, 2, 1),
        balance(2, 12, 'Sick', 10),
        balance(3, 13, 'Earned', 12.67, 1.33, 0.5),
      ],
      [policy(11, 'ALL'), policy(12, 'ALL'), policy(13, 'ALL')]
    );
    expect(s.combined.map((r) => r.leaveTypeName)).toEqual([
      'Casual',
      'Sick',
      'Earned',
    ]);
    expect(s.total).toEqual({ available: 30.67, used: 3.33, pending: 1.5 });
    expect(s.separate).toEqual([]);
  });

  test('a leave type restricted to some employees stays out of the total', () => {
    const s = summariseLeaveByType(
      [balance(1, 11, 'Casual', 8), balance(2, 14, 'Maternity', 180)],
      [policy(11, 'ALL'), policy(14, 'FEMALE')]
    );
    expect(s.total.available).toBe(8);
    expect(s.separate.map((r) => r.leaveTypeName)).toEqual(['Maternity']);
  });

  test('without policies every balance counts', () => {
    const s = summariseLeaveByType(
      [balance(1, 11, 'Casual', 8), balance(2, 14, 'Maternity', 180)],
      undefined
    );
    expect(s.total.available).toBe(188);
  });
});

describe('appliesToEveryone', () => {
  test('ALL and an unset value cover everyone', () => {
    expect(appliesToEveryone('ALL')).toBe(true);
    expect(appliesToEveryone('all')).toBe(true);
    expect(appliesToEveryone(undefined)).toBe(true);
    expect(appliesToEveryone('')).toBe(true);
    expect(appliesToEveryone('FEMALE')).toBe(false);
  });
});
