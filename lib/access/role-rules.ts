/**
 * Which roles may be held on one project, and which a member may assign.
 *
 * A role is held on a project or, with none, across the organization. While
 * the old role checks still run, a role that has a counterpart among the old
 * organization roles holds across the organization only: the old checks know
 * nothing of projects, so a project assignment would either grant the role
 * everywhere or leave the two checks disagreeing. The backend refuses a
 * project on such a role (echno-backend `MatrixRoleAssignments`, design note
 * 2.7), and the form does not offer one, saying why.
 *
 * The role list (`AccessRole`) does not say which roles have a counterpart, so
 * the set is kept here by slug. A slug never changes on rename, and only the
 * starting role templates carry a counterpart, so the set is fixed until the
 * old roles go. It mirrors the `legacy_org_role` column of the backend's
 * `db/data/access/role-templates.csv`. Once the role list carries the field,
 * this set goes and `refusesProject` reads it.
 */

import type {
  AccessRole,
  AccessUser,
} from '@tornotron/echno-core/access/types';

/** Slugs of the starting roles that have a counterpart among the old roles. */
export const ORGANIZATION_WIDE_ROLE_SLUGS: ReadonlySet<string> = new Set([
  'system-admin',
  'project-manager',
  'site-engineer',
  'qa-qc-engineer',
  'store-keeper',
  'hr-admin',
  'safety-officer',
  'org-manager',
  'observation-producer',
]);

/** Whether a role must be given across the organization, never on one project. */
export function refusesProject(role: Pick<AccessRole, 'slug'>): boolean {
  return ORGANIZATION_WIDE_ROLE_SLUGS.has(role.slug);
}

/**
 * The roles the member's own roles may assign, the baseline included among
 * what they hold. Mirrors the backend's rule; the server still checks.
 */
export function assignableRoleIds(
  employeeId: number | undefined,
  users: readonly AccessUser[],
  roles: readonly AccessRole[]
): Set<string> {
  const me = users.find((u) => u.employeeId === employeeId);
  const held = new Set(me?.roleIds);
  return new Set(
    roles
      .filter((r) => r.baseline || held.has(r.id))
      .flatMap((r) => r.grantableRoleIds)
  );
}
