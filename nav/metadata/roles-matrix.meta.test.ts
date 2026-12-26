import { describe, expect, test } from 'bun:test';
import { OrgRole } from '@tornotron/echno-core/employee/types';
import { financeMetadata } from './finance.meta';
import { projectsMetadata } from './projects.meta';
import { thirdPartyMetadata } from './third-party.meta';
import { can } from '../access/evaluate';
import { startingAccess } from '@/test/starting-access';
import {
  CONSTRUCTION_INVOICES_ACCESS,
  FINANCE_CREATE_ACCESS,
  FINANCE_EDIT_ACCESS,
  ISSUE_CREATE_ACCESS,
  ISSUE_EDIT_ACCESS,
  type AccessConfig,
  LABOUR_CREATE_ACCESS,
  LABOUR_EDIT_ACCESS,
  LABOUR_READ_ACCESS,
  SUB_CONTRACT_CREATE_ACCESS,
  SUB_CONTRACT_EDIT_ACCESS,
  VENDOR_CREATE_ACCESS,
  VENDOR_EDIT_ACCESS,
  VENDOR_READ_ACCESS,
} from '../access/roles';

/**
 * Pins the access-matrix permission each finance and project gate asks, and
 * which routes carry them. The backend's `@PreAuthorize("@access.can(...)")`
 * on each endpoint names the same permission.
 */
describe('finance and project gates ask the backend permission', () => {
  test('each gate is matrix only, with the permission the endpoint asks', () => {
    const expected: [string, AccessConfig, string][] = [
      ['ISSUE_CREATE_ACCESS', ISSUE_CREATE_ACCESS, 'issues:create'],
      ['ISSUE_EDIT_ACCESS', ISSUE_EDIT_ACCESS, 'issues:edit'],
      [
        'CONSTRUCTION_INVOICES_ACCESS',
        CONSTRUCTION_INVOICES_ACCESS,
        'finance:read',
      ],
    ];
    for (const [name, config, permission] of expected) {
      expect(config.matrixPermission, name).toBe(permission as never);
      expect(config.allowOrgRoles, name).toBeUndefined();
      expect(config.allowRoles, name).toBeUndefined();
    }
  });

  test('a director, a site manager and an HR manager do not start with issue writes', () => {
    for (const role of [
      OrgRole.DIRECTOR,
      OrgRole.SITE_MANAGER,
      OrgRole.HR_ADMIN,
    ]) {
      expect(
        can(ISSUE_CREATE_ACCESS, [role], startingAccess([role])),
        role
      ).toBe(false);
    }
    expect(
      can(
        ISSUE_CREATE_ACCESS,
        [OrgRole.PROJECT_MANAGER],
        startingAccess([OrgRole.PROJECT_MANAGER])
      )
    ).toBe(true);
  });
});

describe('construction invoices are gated on every route', () => {
  test('list and detail ask finance:read, new and edit the write permission', () => {
    const expected = {
      'finance-invoices': CONSTRUCTION_INVOICES_ACCESS,
      'finance-invoices-[id]': CONSTRUCTION_INVOICES_ACCESS,
      'finance-invoices-new': FINANCE_CREATE_ACCESS,
      'finance-invoices-[id]-edit': FINANCE_EDIT_ACCESS,
    } as const;
    for (const [id, config] of Object.entries(expected)) {
      const meta = financeMetadata[id as keyof typeof expected];
      expect(meta.access, id).toBe(config);
      expect(meta.hideWhenLocked, id).toBe(true);
    }
  });
});

describe('issues: any member reads, the issue permissions write', () => {
  test('the new and edit routes carry the write gates', () => {
    expect(
      projectsMetadata['projects-all-projects-[id]-issues-new'].access
    ).toBe(ISSUE_CREATE_ACCESS);
    expect(
      projectsMetadata['projects-all-projects-[id]-issues-[issueId]-edit']
        .access
    ).toBe(ISSUE_EDIT_ACCESS);
    for (const id of [
      'projects-all-projects-[id]-issues-new',
      'projects-all-projects-[id]-issues-[issueId]-edit',
    ] as const) {
      expect(projectsMetadata[id].hideWhenLocked, id).toBe(true);
    }
  });

  test('the lists and the detail stay open', () => {
    for (const id of [
      'projects-all-issues',
      'projects-all-projects-[id]-issues',
      'projects-all-projects-[id]-issues-[issueId]',
    ] as const) {
      expect(projectsMetadata[id].access, id).toBeUndefined();
    }
  });
});

describe('third party carries the access-matrix permission its pages call', () => {
  test('labour reads, creates and edits under its own permissions', () => {
    const expected = {
      'third-party-labour': LABOUR_READ_ACCESS,
      'third-party-labour-new': LABOUR_CREATE_ACCESS,
      'third-party-labour-[id]': LABOUR_READ_ACCESS,
      'third-party-labour-[id]-edit': LABOUR_EDIT_ACCESS,
    } as const;
    for (const [id, access] of Object.entries(expected)) {
      const meta = thirdPartyMetadata[id as keyof typeof expected];
      expect(meta.access, id).toBe(access);
      expect(meta.hideWhenLocked, id).toBe(true);
    }
  });

  test('vendors read, create and edit under their own permissions', () => {
    expect(thirdPartyMetadata['third-party-vendors'].access).toBe(
      VENDOR_READ_ACCESS
    );
    expect(thirdPartyMetadata['third-party-vendors-[id]'].access).toBe(
      VENDOR_READ_ACCESS
    );
    expect(thirdPartyMetadata['third-party-vendors-new'].access).toBe(
      VENDOR_CREATE_ACCESS
    );
    expect(thirdPartyMetadata['third-party-vendors-[id]-edit'].access).toBe(
      VENDOR_EDIT_ACCESS
    );
  });

  test('sub-contracts are read by any member and written under construction permissions', () => {
    expect(
      thirdPartyMetadata['third-party-sub-contracts'].access
    ).toBeUndefined();
    expect(
      thirdPartyMetadata['third-party-sub-contracts-[id]'].access
    ).toBeUndefined();
    expect(thirdPartyMetadata['third-party-sub-contracts-new'].access).toBe(
      SUB_CONTRACT_CREATE_ACCESS
    );
    expect(
      thirdPartyMetadata['third-party-sub-contracts-[id]-edit'].access
    ).toBe(SUB_CONTRACT_EDIT_ACCESS);
  });

  test('the section root stays open so the group still renders', () => {
    expect(thirdPartyMetadata['third-party'].access).toBeUndefined();
  });
});
