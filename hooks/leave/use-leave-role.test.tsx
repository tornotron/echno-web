import { afterAll, describe, expect, mock, test } from 'bun:test';
import { renderHook } from '@testing-library/react';
import * as realAuthorization from '@/hooks/use-authorization';

// Module mocks outlive this file, so the real module is put back afterwards.
const saved = { ...realAuthorization };
let flags = { isAdmin: false, isManagerOrAbove: false, isLoading: false };
mock.module('@/hooks/use-authorization', () => ({
  ...saved,
  useAuthorization: () => flags,
}));

const { useLeaveRole, hasLeaveRole, hasAnyLeaveRole, LeaveRole } =
  await import('./use-leave-role');

afterAll(() => {
  mock.module('@/hooks/use-authorization', () => saved);
});

describe('what a leave role may do', () => {
  test.each([
    // isAdmin, isManagerOrAbove, role, approve, policies, all, team
    [false, false, LeaveRole.EMPLOYEE, false, false, false, false],
    [false, true, LeaveRole.MANAGER, true, false, false, true],
    [true, false, LeaveRole.ADMIN, true, true, true, true],
    [true, true, LeaveRole.ADMIN, true, true, true, true],
  ])(
    'admin=%p manager=%p',
    (isAdmin, isManagerOrAbove, role, approve, policies, all, team) => {
      flags = { isAdmin, isManagerOrAbove, isLoading: false };
      const { result } = renderHook(() => useLeaveRole());
      expect(result.current).toMatchObject({
        role,
        canApprove: approve,
        canManagePolicies: policies,
        canViewAllRequests: all,
        canViewTeamRequests: team,
        canViewOwnRequests: true,
      });
      expect(hasLeaveRole(result.current, role)).toBe(true);
      expect(hasAnyLeaveRole(result.current, [role])).toBe(true);
      expect(hasAnyLeaveRole(result.current, [])).toBe(false);
    }
  );
});
