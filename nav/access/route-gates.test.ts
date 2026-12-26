/**
 * A hidden button does not stop anyone typing the address, so each page that
 * needs a permission holds its own gate. These check that the form routes
 * carry one, that the route metadata names the same gate, and where the
 * starting roles land.
 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { OrgRole } from '@tornotron/echno-core/employee/types';
import { startingAccess } from '@/test/starting-access';
import { metadataRegistry } from '@/nav/metadata';
import { can } from './evaluate';
import {
  CHECKLIST_EDIT_ACCESS,
  EMPLOYEE_EDIT_ACCESS,
  EXPENSE_CREATE_ACCESS,
  INSPECTION_CREATE_ACCESS,
  INSPECTION_EDIT_ACCESS,
  INVITATION_ACCESS,
  MATERIALS_CREATE_ACCESS,
  PROJECT_EDIT_ACCESS,
  TASK_CREATE_ACCESS,
  type AccessConfig,
} from './roles';

const APP = 'app/users/dashboard';

/** Form routes that rightly carry no gate from this file. */
const UNGATED = new Set([
  // Self-service: every member applies for their own leave.
  'attendance/my-leaves/apply',
  // Open to whoever the platform lets create an organization.
  'organizations/new',
  // Only redirects to the detail page, which is gated.
  'resources/transfers/[id]/edit',
]);

const formRoutes = [...new Glob('**/page.tsx').scanSync(APP)]
  .map((file) => file.replace(/\/page\.tsx$/, ''))
  .filter((route) => /(^|\/)(new|edit|run|apply)$/.test(route))
  .toSorted();

describe('every form route holds a gate on the page', () => {
  test.each(formRoutes.filter((route) => !UNGATED.has(route)))(
    '%s',
    (route) => {
      const source = readFileSync(`${APP}/${route}/page.tsx`, 'utf8');
      expect(source).toMatch(/<AccessGate/);
    }
  );
});

/** Route, its gate, and the org roles that start with it. */
const ROUTES: [string, AccessConfig, OrgRole[]][] = [
  [
    'inspections-[id]-edit',
    INSPECTION_EDIT_ACCESS,
    [
      OrgRole.SYSTEM_ADMIN,
      OrgRole.PROJECT_MANAGER,
      OrgRole.QA_ENGINEER,
      OrgRole.SAFETY_OFFICER,
    ],
  ],
  [
    'inspections-new',
    INSPECTION_CREATE_ACCESS,
    [
      OrgRole.SYSTEM_ADMIN,
      OrgRole.PROJECT_MANAGER,
      OrgRole.QA_ENGINEER,
      OrgRole.SAFETY_OFFICER,
      OrgRole.OBSERVATION_PRODUCER,
    ],
  ],
  [
    'inspections-checklists-[id]',
    CHECKLIST_EDIT_ACCESS,
    [OrgRole.SYSTEM_ADMIN, OrgRole.QA_ENGINEER],
  ],
  [
    'projects-all-projects-[id]-edit',
    PROJECT_EDIT_ACCESS,
    [OrgRole.SYSTEM_ADMIN, OrgRole.PROJECT_MANAGER],
  ],
  [
    'projects-all-projects-[id]-tasks-new',
    TASK_CREATE_ACCESS,
    [OrgRole.SYSTEM_ADMIN, OrgRole.PROJECT_MANAGER],
  ],
  [
    'finance-expenses-new',
    EXPENSE_CREATE_ACCESS,
    [OrgRole.SYSTEM_ADMIN, OrgRole.PROJECT_MANAGER],
  ],
  [
    'resources-materials-new',
    MATERIALS_CREATE_ACCESS,
    [OrgRole.SYSTEM_ADMIN, OrgRole.PROJECT_MANAGER],
  ],
  [
    'workforce-employees-invitations-new',
    INVITATION_ACCESS,
    [OrgRole.SYSTEM_ADMIN, OrgRole.HR_ADMIN],
  ],
];

describe('route gates and the starting roles', () => {
  test.each(ROUTES)('%s', (id, config, admitted) => {
    expect(metadataRegistry[id]?.access).toEqual(config);
    for (const role of Object.values(OrgRole))
      expect(can(config, [role], startingAccess([role])), role).toBe(
        admitted.includes(role)
      );
  });

  test('a member edits their own record only, without the wider grant', () => {
    expect(can(EMPLOYEE_EDIT_ACCESS, [], startingAccess([]))).toBe(false);
  });
});
