import { describe, expect, test } from 'bun:test';
import type { CurrentUserAccess } from '@tornotron/echno-core/access/types';
import { OrgRole } from '@tornotron/echno-core/employee/types';
import { startingAccess } from '@/test/starting-access';
import { inspectionsMetadata } from '@/nav/metadata/inspections.meta';
import { can, usesMatrix } from './evaluate';
import {
  ATTENDANCE_CONFIG_ACCESS,
  CHECKLIST_CREATE_ACCESS,
  HOLIDAY_CREATE_ACCESS,
  HOLIDAY_DELETE_ACCESS,
  HOLIDAY_EDIT_ACCESS,
  HOLIDAY_MANAGE_ACCESS,
  BILLING_ACCESS,
  BILLING_CHECKOUT_ACCESS,
  BILLING_PAY_ACCESS,
  BIM_APPROVE_ACCESS,
  BIM_UPLOAD_ACCESS,
  CONSTRUCTION_INVOICES_ACCESS,
  EMPLOYEE_LIST_ACCESS,
  FINANCE_APPROVE_ACCESS,
  FINANCE_CREATE_ACCESS,
  FINANCE_EDIT_ACCESS,
  FINANCE_LEDGER_ACCESS,
  FINANCE_REPORTS_ACCESS,
  INSPECTION_EDIT_ACCESS,
  ISSUE_CREATE_ACCESS,
  ISSUE_EDIT_ACCESS,
  LEAVE_ORG_ACCESS,
  LEAVE_ORG_READ_ACCESS,
  LEAVE_POLICIES_MAINTAIN_ACCESS,
  LEAVE_POLICIES_READ_ACCESS,
  LEAVE_POLICY_CREATE_ACCESS,
  ORG_ADMIN_EDIT_ACCESS,
  PAYABLES_ACCESS,
  PAYABLES_CREATE_ACCESS,
  PAYABLES_EDIT_ACCESS,
  PROGRESS_RECORD_ACCESS,
  PROJECT_COMPLETE_ACCESS,
  PROJECT_TEAM_ADD_ACCESS,
  PROJECT_TEAM_REMOVE_ACCESS,
  REVERSAL_DECIDE_ACCESS,
  RISK_CREATE_ACCESS,
  RISK_DELETE_ACCESS,
  RISK_EDIT_ACCESS,
  ISSUE_DELETE_ACCESS,
  SCHEDULE_CREATE_ACCESS,
  SCHEDULE_DELETE_ACCESS,
  SCHEDULE_EDIT_ACCESS,
  TASK_EDIT_ACCESS,
  VISION_SETTINGS_ACCESS,
  type AccessConfig,
} from './roles';

/**
 * The project, finance, workforce and settings gates moved from fixed org
 * roles to the access matrix. Each row names the org roles the gate admitted
 * before the move; with the access the backend's starting roles grant
 * (`test/starting-access.ts`), every org role must land where it did, so
 * nobody gains or loses a screen or a button today.
 */
const SA = OrgRole.SYSTEM_ADMIN;
const PM = OrgRole.PROJECT_MANAGER;
const HR = OrgRole.HR_ADMIN;
const SE = OrgRole.SITE_ENGINEER;

const REPLACED: [string, AccessConfig, OrgRole[]][] = [
  ['BILLING_ACCESS', BILLING_ACCESS, [SA]],
  ['BILLING_CHECKOUT_ACCESS', BILLING_CHECKOUT_ACCESS, [SA]],
  ['BILLING_PAY_ACCESS', BILLING_PAY_ACCESS, [SA]],
  ['ORG_ADMIN_EDIT_ACCESS', ORG_ADMIN_EDIT_ACCESS, [SA]],
  ['VISION_SETTINGS_ACCESS', VISION_SETTINGS_ACCESS, [SA]],
  ['ISSUE_CREATE_ACCESS', ISSUE_CREATE_ACCESS, [SA, PM]],
  ['ISSUE_EDIT_ACCESS', ISSUE_EDIT_ACCESS, [SA, PM]],
  ['TASK_EDIT_ACCESS', TASK_EDIT_ACCESS, [SA, PM]],
  ['PROJECT_TEAM_ADD_ACCESS', PROJECT_TEAM_ADD_ACCESS, [SA, PM]],
  ['PROJECT_TEAM_REMOVE_ACCESS', PROJECT_TEAM_REMOVE_ACCESS, [SA, PM]],
  ['PROJECT_COMPLETE_ACCESS', PROJECT_COMPLETE_ACCESS, [SA]],
  ['RISK_CREATE_ACCESS', RISK_CREATE_ACCESS, [SA, PM]],
  ['RISK_EDIT_ACCESS', RISK_EDIT_ACCESS, [SA, PM]],
  ['RISK_DELETE_ACCESS', RISK_DELETE_ACCESS, [SA, PM]],
  ['ISSUE_DELETE_ACCESS', ISSUE_DELETE_ACCESS, [SA, PM]],
  ['CONSTRUCTION_INVOICES_ACCESS', CONSTRUCTION_INVOICES_ACCESS, [SA, PM]],
  ['FINANCE_CREATE_ACCESS', FINANCE_CREATE_ACCESS, [SA, PM]],
  ['FINANCE_EDIT_ACCESS', FINANCE_EDIT_ACCESS, [SA, PM]],
  ['FINANCE_APPROVE_ACCESS', FINANCE_APPROVE_ACCESS, [SA, PM]],
  ['FINANCE_REPORTS_ACCESS', FINANCE_REPORTS_ACCESS, [SA, PM]],
  ['FINANCE_LEDGER_ACCESS', FINANCE_LEDGER_ACCESS, [SA, PM]],
  ['PAYABLES_ACCESS', PAYABLES_ACCESS, [SA]],
  ['PAYABLES_CREATE_ACCESS', PAYABLES_CREATE_ACCESS, [SA]],
  ['PAYABLES_EDIT_ACCESS', PAYABLES_EDIT_ACCESS, [SA]],
  ['SCHEDULE_CREATE_ACCESS', SCHEDULE_CREATE_ACCESS, [SA, PM]],
  ['SCHEDULE_EDIT_ACCESS', SCHEDULE_EDIT_ACCESS, [SA, PM]],
  ['SCHEDULE_DELETE_ACCESS', SCHEDULE_DELETE_ACCESS, [SA, PM]],
  ['PROGRESS_RECORD_ACCESS', PROGRESS_RECORD_ACCESS, [SA, PM, SE]],
  ['EMPLOYEE_LIST_ACCESS', EMPLOYEE_LIST_ACCESS, [SA, HR, PM]],
  ['LEAVE_ORG_ACCESS', LEAVE_ORG_ACCESS, [SA, HR]],
  ['LEAVE_ORG_READ_ACCESS', LEAVE_ORG_READ_ACCESS, [SA, HR]],
  ['LEAVE_POLICIES_READ_ACCESS', LEAVE_POLICIES_READ_ACCESS, [SA, HR]],
  ['LEAVE_POLICIES_MAINTAIN_ACCESS', LEAVE_POLICIES_MAINTAIN_ACCESS, [SA, HR]],
  ['LEAVE_POLICY_CREATE_ACCESS', LEAVE_POLICY_CREATE_ACCESS, [SA]],
  ['ATTENDANCE_CONFIG_ACCESS', ATTENDANCE_CONFIG_ACCESS, [SA, HR]],
  // The holiday page was on the admin tier; HR Admin holds `working-time`
  // writes on the backend and now reaches it.
  ['HOLIDAY_CREATE_ACCESS', HOLIDAY_CREATE_ACCESS, [SA, HR]],
  ['HOLIDAY_EDIT_ACCESS', HOLIDAY_EDIT_ACCESS, [SA, HR]],
  ['HOLIDAY_DELETE_ACCESS', HOLIDAY_DELETE_ACCESS, [SA, HR]],
  ['HOLIDAY_MANAGE_ACCESS', HOLIDAY_MANAGE_ACCESS, [SA, HR]],
  [
    'CHECKLIST_CREATE_ACCESS',
    CHECKLIST_CREATE_ACCESS,
    [SA, OrgRole.QA_ENGINEER],
  ],
];

const ALL_ORG_ROLES = Object.values(OrgRole) as OrgRole[];

function grantsOnly(
  grants: Record<string, CurrentUserAccess['grants'][string]>
): CurrentUserAccess {
  return { organizationId: 1, employeeId: 1, grants, projectGrants: {} };
}

/** Every permission a config asks, flattened. */
function permissionsOf(config: AccessConfig): string[] {
  return [
    ...(config.matrixPermission ? [config.matrixPermission] : []),
    ...(config.allMatrixPermissions ?? []),
    ...(config.anyMatrixPermission ?? []).slice(0, 1),
  ];
}

describe('gates moved to the access matrix', () => {
  test('every replaced gate is matrix only', () => {
    for (const [name, config] of REPLACED) {
      expect(usesMatrix(config), name).toBe(true);
      expect(config.allowOrgRoles, name).toBeUndefined();
      expect(config.allowRoles, name).toBeUndefined();
    }
  });

  test('every org role starts where it was', () => {
    for (const [name, config, before] of REPLACED)
      for (const role of ALL_ORG_ROLES)
        expect(
          can(config, [role], startingAccess([role])),
          `${name} for ${role}`
        ).toBe(before.includes(role));
  });

  test('a custom role holding the permission passes without the old org role', () => {
    for (const [name, config] of REPLACED) {
      const scope = config.matrixScope ?? 'ALL';
      const grants = Object.fromEntries(
        permissionsOf(config).map((p) => [p, [scope]])
      );
      expect(can(config, [OrgRole.LABORER], grantsOnly(grants)), name).toBe(
        true
      );
    }
  });

  test('the old org role is refused once the organization takes the permission away', () => {
    for (const [name, config, before] of REPLACED) {
      const role = before[0];
      const access = startingAccess([role]);
      const stripped = { ...access.grants };
      for (const p of permissionsOf(config)) delete stripped[p];
      for (const p of config.anyMatrixPermission ?? []) delete stripped[p];
      expect(can(config, [role], { ...access, grants: stripped }), name).toBe(
        false
      );
    }
  });

  test('a scope-limited gate refuses a grant at a narrower scope', () => {
    const own = grantsOnly({ 'team:read': ['OWN'], 'leave:read': ['OWN'] });
    expect(can(EMPLOYEE_LIST_ACCESS, [], own)).toBe(false);
    expect(can(LEAVE_ORG_ACCESS, [], own)).toBe(false);
  });

  test('fails closed while the access is loading', () => {
    for (const [name, config] of REPLACED)
      expect(can(config, [SA], undefined), name).toBe(false);
  });
});

/**
 * Gates that were on the coarse tiers (`isManagerOrAbove`) admitted roles the
 * backend refused. On the matrix they follow the backend: the roles that
 * start with the permission pass, the rest are refused, as the API refuses
 * them.
 */
describe('gates that left the coarse tiers follow the backend', () => {
  const rows: [string, AccessConfig, OrgRole[]][] = [
    ['REVERSAL_DECIDE_ACCESS', REVERSAL_DECIDE_ACCESS, [SA, PM]],
    ['BIM_UPLOAD_ACCESS', BIM_UPLOAD_ACCESS, [SA, PM]],
    ['BIM_APPROVE_ACCESS', BIM_APPROVE_ACCESS, [SA, PM]],
  ];
  test('the starting roles the backend admits pass, the others do not', () => {
    for (const [name, config, admitted] of rows)
      for (const role of ALL_ORG_ROLES)
        expect(
          can(config, [role], startingAccess([role])),
          `${name} for ${role}`
        ).toBe(admitted.includes(role));
  });
});

describe('the run sheet asks for inspections:edit across the organization', () => {
  const run = { matrixPermission: 'inspections:edit', matrixScope: 'ALL' };
  const gates: [string, AccessConfig | undefined][] = [
    ['the buttons and the page', INSPECTION_EDIT_ACCESS],
    ['the route', inspectionsMetadata['inspections-[id]-run'].access],
  ];

  test('a starting role that may edit inspections passes', () => {
    for (const [name, config] of gates) {
      expect(config, name).toMatchObject(run);
      expect(can(config!, [SA], startingAccess([SA])), name).toBe(true);
    }
  });

  test('a role held on one project does not pass', () => {
    const member: CurrentUserAccess = {
      organizationId: 1,
      employeeId: 1,
      grants: {},
      projectGrants: { 3: { 'inspections:edit': ['ALL'] } },
    };
    for (const [name, config] of gates)
      expect(can(config!, [], member), name).toBe(false);
  });

  test('a grant on assigned projects only does not pass', () => {
    const assigned: CurrentUserAccess = {
      organizationId: 1,
      employeeId: 1,
      grants: { 'inspections:edit': ['ASSIGNED_PROJECTS'] },
      projectGrants: {},
    };
    for (const [name, config] of gates)
      expect(can(config!, [], assigned), name).toBe(false);
  });
});
