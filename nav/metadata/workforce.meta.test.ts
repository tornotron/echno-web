import { describe, expect, test } from 'bun:test';
import { OrgRole } from '@tornotron/echno-core/employee/types';
import { canAccess } from '../access/evaluate';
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
