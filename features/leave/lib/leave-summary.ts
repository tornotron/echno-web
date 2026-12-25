/**
 * features/leave/lib/leave-summary.ts
 *
 * The per-type breakdown behind the Leave Summary on My Leaves. The summary
 * used to print the backend's single cross-type total, which added casual,
 * sick, earned and maternity days together as if they were interchangeable.
 * Here the total is built from the same balances the cards show, so the two
 * always agree, and a leave type restricted to some employees (maternity,
 * paternity: any policy whose Applies To is not everyone) is listed on its
 * own and left out of the total.
 */

import type {
  LeaveBalance,
  LeavePolicy,
} from '@tornotron/echno-core/leave/types';

export interface LeaveTypeSummaryRow {
  balanceId: number;
  leavePolicyId: number;
  leaveTypeName: string;
  available: number;
  used: number;
  pending: number;
}

export interface LeaveSummaryByType {
  /** Leave types that add into the total, in balance order. */
  combined: LeaveTypeSummaryRow[];
  /** Leave types shown on their own, outside the total. */
  separate: LeaveTypeSummaryRow[];
  /** Sums over `combined` only. */
  total: { available: number; used: number; pending: number };
}

/** Whether a policy's Applies To setting covers every employee. */
export function appliesToEveryone(
  applicableGenders: string | undefined
): boolean {
  return !applicableGenders || applicableGenders.trim().toUpperCase() === 'ALL';
}

// Two decimals, the scale the backend keeps day counts at, so a sum of
// 0.33-day accruals does not print a float tail.
function roundDays(n: number): number {
  return Math.round(n * 100) / 100;
}

export function summariseLeaveByType(
  balances: readonly LeaveBalance[],
  policies: readonly LeavePolicy[] | undefined
): LeaveSummaryByType {
  const restricted = new Set(
    (policies ?? [])
      .filter((p) => !appliesToEveryone(p.applicableGenders))
      .map((p) => p.id)
  );

  const combined: LeaveTypeSummaryRow[] = [];
  const separate: LeaveTypeSummaryRow[] = [];
  for (const b of balances) {
    const row: LeaveTypeSummaryRow = {
      balanceId: b.id,
      leavePolicyId: b.leavePolicyId,
      leaveTypeName: b.leaveTypeName ?? 'Leave',
      available: b.availableBalance ?? 0,
      used: b.used ?? 0,
      pending: b.pending ?? 0,
    };
    (restricted.has(b.leavePolicyId) ? separate : combined).push(row);
  }

  const total = { available: 0, used: 0, pending: 0 };
  for (const r of combined) {
    total.available += r.available;
    total.used += r.used;
    total.pending += r.pending;
  }

  return {
    combined,
    separate,
    total: {
      available: roundDays(total.available),
      used: roundDays(total.used),
      pending: roundDays(total.pending),
    },
  };
}
