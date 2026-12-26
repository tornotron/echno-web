/**
 * Which roles an invitation can give on one project.
 *
 * A role is held on a project or, with none, across the organization. While
 * the old role checks still run, a role that has a counterpart among the old
 * organization roles holds across the organization only: the old checks know
 * nothing of projects, so a project assignment would either grant the role
 * everywhere or leave the two checks disagreeing. The backend refuses a
 * project on such a role (echno-backend `MatrixRoleAssignments`, design note
 * 2.7), and the form does not offer one, saying why.
 *
 * The roles come from `GET /invitations/web/assignable-roles`, which lists
 * only what the inviter may give, by the rule the backend checks the
 * invitation with, and says of each role whether it is organization wide.
 */

import { ApiError } from '@tornotron/echno-core';
import type {
  MemberInvitationAssignableRole,
  MemberInvitationRole,
} from '@tornotron/echno-core/member-invitations/types';

/** What the rules here read of a role. */
export type InvitableRole = Pick<
  MemberInvitationAssignableRole,
  'id' | 'organizationWideOnly'
>;

/** Shown beside a role that cannot be given on one project. */
export const ORGANIZATION_WIDE_NOTE =
  'Holds across the organization for now. It still has a counterpart among the old roles, which have no idea of a project, so it cannot be given on one project yet.';

/** What the backend says when a project is sent for such a role. */
const PROJECT_REFUSED_MARKER = 'cannot be given on one project';

/** Whether a role must be given across the organization, never on one project. */
export function refusesProject(role: InvitableRole): boolean {
  return role.organizationWideOnly;
}

/** One role ticked on the form, with the project chosen for it, if any. */
export interface RoleSelection {
  roleId: string;
  /** A project id, or absent for across the organization. */
  projectId?: number;
}

/**
 * Turns the form's selections into the request's roles. A role that refuses a
 * project is always sent across the organization, whatever the selection
 * holds, and a selection whose role is not in the list is dropped.
 */
export function toInvitationRoles(
  selections: RoleSelection[],
  roles: readonly InvitableRole[]
): MemberInvitationRole[] {
  const byId = new Map(roles.map((role) => [role.id, role]));
  const result: MemberInvitationRole[] = [];
  for (const selection of selections) {
    const role = byId.get(selection.roleId);
    if (!role) continue;
    result.push(
      selection.projectId === undefined || refusesProject(role)
        ? { roleId: role.id }
        : { roleId: role.id, projectId: selection.projectId }
    );
  }
  return result;
}

/**
 * Whether a failed request is the backend refusing a project on such a role,
 * so it can be shown with the roles rather than as a generic error.
 */
export function isProjectRefusal(error: unknown): boolean {
  if (!(error instanceof ApiError) || error.status !== 400) return false;
  return `${error.message ?? ''} ${error.details ?? ''}`.includes(
    PROJECT_REFUSED_MARKER
  );
}
