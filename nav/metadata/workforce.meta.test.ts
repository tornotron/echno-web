import { describe, expect, test } from 'bun:test';
import { OrgRole } from '@tornotron/echno-core/employee/types';
import { canAccess, resolveSidebarAccess } from '../access/evaluate';
import type { Role } from '../access/roles';
import { getSidebarItems } from '../index';
import { startingAccess } from '@/test/starting-access';
import { workforceMetadata } from './workforce.meta';

/**
 * `GET /employee/web` and `/employee/web/paginated` ask `team:read` across
 * the organization (`EmployeeControllerWeb`), so the Employees menu item is
 * locked for anyone who can only read their own record.
 */
function ctx(orgRoles: string[]) {
  return { isAuthenticated: true, orgRoles, access: startingAccess(orgRoles) };
}

describe('Employees menu item follows the employee list gate', () => {
  const item = workforceMetadata['workforce-employees'];

  test('asks team:read at the everything scope', () => {
    expect(item.access?.matrixPermission).toBe('team:read');
    expect(item.access?.matrixScope).toBe('ALL');
  });

  test('is open to the starting roles the backend admits and locked for the rest', () => {
    for (const role of [
      OrgRole.SYSTEM_ADMIN,
      OrgRole.HR_ADMIN,
      OrgRole.PROJECT_MANAGER,
    ])
      expect(canAccess(item.access ?? {}, ctx([role]))).toBe(true);
    expect(canAccess(item.access ?? {}, ctx([OrgRole.SITE_ENGINEER]))).toBe(
      false
    );
    expect(canAccess(item.access ?? {}, ctx([OrgRole.DIRECTOR]))).toBe(false);
  });
});

/** The leave rows the sidebar draws under Workforce. */
const leaveRows = (role: Role, access: ReturnType<typeof startingAccess>) =>
  resolveSidebarAccess(getSidebarItems(), {
    isAuthenticated: true,
    role,
    access,
  })
    .find((item) => item.id === 'workforce')!
    .children.filter((item) => item.id.startsWith('workforce-leaves'))
    .map((item) => item.label);

describe('the Employee Leave menu follows its pages', () => {
  test('a manager keeps the Employee Leave row', () => {
    for (const role of [OrgRole.SYSTEM_ADMIN, OrgRole.HR_ADMIN])
      expect(leaveRows('manager', startingAccess([role]))).toEqual([
        'Employee Leave',
      ]);
  });

  test('an employee on the starting grants is offered no leave row', () => {
    expect(leaveRows('employee', startingAccess([OrgRole.LABORER]))).toEqual(
      []
    );
  });

  test('an employee-tier role with leave-policy read is offered Policies', () => {
    const base = startingAccess([OrgRole.LABORER]);
    const access = {
      ...base,
      grants: { ...base.grants, 'leave-policies:read': ['ALL' as const] },
    };
    expect(leaveRows('employee', access)).toEqual(['Leave Policies']);
  });
});
