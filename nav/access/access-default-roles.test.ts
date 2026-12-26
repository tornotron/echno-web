/**
 * The stores and third-party gates read the access matrix. These tests pin
 * two things: that with the starting roles they admit exactly the org roles
 * the old gates named, so nobody gained or lost a screen when they moved, and
 * that they follow the matrix rather than the role name, so a role an
 * organization made itself counts and a stripped-down built-in role does not.
 */
import { describe, expect, test } from 'bun:test';
import type { CurrentUserAccess } from '@tornotron/echno-core/access/types';
import { OrgRole } from '@tornotron/echno-core/employee/types';
import { can } from './evaluate';
import {
  APPROVE_OWN_DOCUMENTS_ACCESS,
  GOODS_RECEIPTS_READ_ACCESS,
  INDENTS_READ_ACCESS,
  LABOUR_CREATE_ACCESS,
  LABOUR_DELETE_ACCESS,
  LABOUR_EDIT_ACCESS,
  LABOUR_READ_ACCESS,
  MATERIAL_CONSUMPTION_READ_ACCESS,
  MATERIALS_READ_ACCESS,
  PURCHASE_ORDERS_READ_ACCESS,
  SITE_TRANSFER_CREATE_ACCESS,
  SITE_TRANSFER_EDIT_ACCESS,
  SITE_TRANSFER_READ_ACCESS,
  STOCK_ADJUSTMENT_APPROVE_ACCESS,
  STOCK_ADJUSTMENT_CREATE_ACCESS,
  STOCK_ADJUSTMENT_DELETE_ACCESS,
  STOCK_ADJUSTMENT_EDIT_ACCESS,
  STOCK_ADJUSTMENT_READ_ACCESS,
  STORAGE_LOCATION_CREATE_ACCESS,
  STORAGE_LOCATION_DELETE_ACCESS,
  STORAGE_LOCATION_EDIT_ACCESS,
  STORAGE_LOCATION_READ_ACCESS,
  SUB_CONTRACT_CREATE_ACCESS,
  SUB_CONTRACT_DELETE_ACCESS,
  SUB_CONTRACT_EDIT_ACCESS,
  VENDOR_CREATE_ACCESS,
  VENDOR_DELETE_ACCESS,
  VENDOR_EDIT_ACCESS,
  VENDOR_FINANCIALS_ACCESS,
  VENDOR_READ_ACCESS,
  type AccessConfig,
} from './roles';

/**
 * The starting roles' grants for the permissions these gates ask, as the
 * backend seeds them (`db/data/access/role-template-grants*.csv`, after the
 * access changesets' deletes). Only the roles carried over from an org role
 * are listed, keyed by that org role; every member also holds the baseline,
 * which grants none of these.
 */
const STARTING_GRANTS: Record<string, string[]> = {
  [OrgRole.SYSTEM_ADMIN]: [
    'construction:create',
    'construction:delete',
    'construction:edit',
    'goods-receipts:read',
    'indents:read',
    'inventory:approve',
    'inventory:create',
    'inventory:delete',
    'inventory:edit',
    'inventory:read',
    'labour:create',
    'labour:delete',
    'labour:edit',
    'labour:read',
    'material-consumption:read',
    'materials:read',
    'org-admin:approve-own-documents',
    'purchase-orders:read',
    'site-transfers:create',
    'site-transfers:edit',
    'site-transfers:read',
    'storage-locations:create',
    'storage-locations:delete',
    'storage-locations:edit',
    'storage-locations:read',
    'vendors:create',
    'vendors:delete',
    'vendors:edit',
    'vendors:read',
    'vendors:read-financials',
  ],
  [OrgRole.PROJECT_MANAGER]: [
    'construction:create',
    'construction:delete',
    'construction:edit',
    'goods-receipts:read',
    'indents:read',
    'inventory:approve',
    'inventory:create',
    'inventory:delete',
    'inventory:edit',
    'inventory:read',
    'material-consumption:read',
    'materials:read',
    'purchase-orders:read',
    'site-transfers:read',
    'storage-locations:read',
  ],
  [OrgRole.STORE_KEEPER]: [
    'goods-receipts:read',
    'indents:read',
    'inventory:create',
    'inventory:edit',
    'inventory:read',
    'material-consumption:read',
    'materials:read',
    'purchase-orders:read',
    'site-transfers:create',
    'site-transfers:edit',
    'site-transfers:read',
    'storage-locations:read',
    'vendors:read',
  ],
  [OrgRole.HR_ADMIN]: [
    'labour:create',
    'labour:delete',
    'labour:edit',
    'labour:read',
  ],
  [OrgRole.SITE_ENGINEER]: [],
  [OrgRole.DIRECTOR]: [],
  [OrgRole.SITE_MANAGER]: [],
  [OrgRole.LABORER]: [],
};

function accessOf(permissions: string[]): CurrentUserAccess {
  return {
    organizationId: 1,
    employeeId: 7,
    grants: Object.fromEntries(permissions.map((p) => [p, ['ALL' as const]])),
    projectGrants: {},
  };
}

const STORES = [
  OrgRole.STORE_KEEPER,
  OrgRole.PROJECT_MANAGER,
  OrgRole.SYSTEM_ADMIN,
];
const PROJECT_PAIR = [OrgRole.SYSTEM_ADMIN, OrgRole.PROJECT_MANAGER];
const STORE_PAIR = [OrgRole.SYSTEM_ADMIN, OrgRole.STORE_KEEPER];
const ADMIN = [OrgRole.SYSTEM_ADMIN];
const HR = [OrgRole.SYSTEM_ADMIN, OrgRole.HR_ADMIN];

/** Each gate beside the org roles the gate it replaced admitted. */
const REPLACED: [string, AccessConfig, string[]][] = [
  ['MATERIALS_READ_ACCESS', MATERIALS_READ_ACCESS, STORES],
  ['GOODS_RECEIPTS_READ_ACCESS', GOODS_RECEIPTS_READ_ACCESS, STORES],
  ['INDENTS_READ_ACCESS', INDENTS_READ_ACCESS, STORES],
  ['PURCHASE_ORDERS_READ_ACCESS', PURCHASE_ORDERS_READ_ACCESS, STORES],
  [
    'MATERIAL_CONSUMPTION_READ_ACCESS',
    MATERIAL_CONSUMPTION_READ_ACCESS,
    STORES,
  ],
  ['SITE_TRANSFER_READ_ACCESS', SITE_TRANSFER_READ_ACCESS, STORES],
  ['SITE_TRANSFER_CREATE_ACCESS', SITE_TRANSFER_CREATE_ACCESS, STORE_PAIR],
  ['SITE_TRANSFER_EDIT_ACCESS', SITE_TRANSFER_EDIT_ACCESS, STORE_PAIR],
  ['STORAGE_LOCATION_READ_ACCESS', STORAGE_LOCATION_READ_ACCESS, STORES],
  ['STORAGE_LOCATION_CREATE_ACCESS', STORAGE_LOCATION_CREATE_ACCESS, ADMIN],
  ['STORAGE_LOCATION_EDIT_ACCESS', STORAGE_LOCATION_EDIT_ACCESS, ADMIN],
  ['STORAGE_LOCATION_DELETE_ACCESS', STORAGE_LOCATION_DELETE_ACCESS, ADMIN],
  ['STOCK_ADJUSTMENT_READ_ACCESS', STOCK_ADJUSTMENT_READ_ACCESS, STORES],
  ['STOCK_ADJUSTMENT_CREATE_ACCESS', STOCK_ADJUSTMENT_CREATE_ACCESS, STORES],
  ['STOCK_ADJUSTMENT_EDIT_ACCESS', STOCK_ADJUSTMENT_EDIT_ACCESS, STORES],
  [
    'STOCK_ADJUSTMENT_APPROVE_ACCESS',
    STOCK_ADJUSTMENT_APPROVE_ACCESS,
    PROJECT_PAIR,
  ],
  [
    'STOCK_ADJUSTMENT_DELETE_ACCESS',
    STOCK_ADJUSTMENT_DELETE_ACCESS,
    PROJECT_PAIR,
  ],
  ['APPROVE_OWN_DOCUMENTS_ACCESS', APPROVE_OWN_DOCUMENTS_ACCESS, ADMIN],
  ['VENDOR_READ_ACCESS', VENDOR_READ_ACCESS, STORE_PAIR],
  ['VENDOR_FINANCIALS_ACCESS', VENDOR_FINANCIALS_ACCESS, ADMIN],
  ['VENDOR_CREATE_ACCESS', VENDOR_CREATE_ACCESS, ADMIN],
  ['VENDOR_EDIT_ACCESS', VENDOR_EDIT_ACCESS, ADMIN],
  ['VENDOR_DELETE_ACCESS', VENDOR_DELETE_ACCESS, ADMIN],
  ['LABOUR_READ_ACCESS', LABOUR_READ_ACCESS, HR],
  ['LABOUR_CREATE_ACCESS', LABOUR_CREATE_ACCESS, HR],
  ['LABOUR_EDIT_ACCESS', LABOUR_EDIT_ACCESS, HR],
  ['LABOUR_DELETE_ACCESS', LABOUR_DELETE_ACCESS, HR],
  ['SUB_CONTRACT_CREATE_ACCESS', SUB_CONTRACT_CREATE_ACCESS, PROJECT_PAIR],
  ['SUB_CONTRACT_EDIT_ACCESS', SUB_CONTRACT_EDIT_ACCESS, PROJECT_PAIR],
  ['SUB_CONTRACT_DELETE_ACCESS', SUB_CONTRACT_DELETE_ACCESS, PROJECT_PAIR],
];

describe('stores and third-party gates read the access matrix', () => {
  test('every gate names a matrix permission and no org role', () => {
    for (const [name, config] of REPLACED) {
      expect(config.matrixPermission, name).toBeDefined();
      expect(config.allowOrgRoles, name).toBeUndefined();
      expect(config.allowRoles, name).toBeUndefined();
    }
  });

  test('with the starting roles, each admits exactly the org roles the old gate did', () => {
    for (const [name, config, before] of REPLACED) {
      for (const [role, grants] of Object.entries(STARTING_GRANTS)) {
        expect(can(config, [role], accessOf(grants)), `${name} ${role}`).toBe(
          before.includes(role)
        );
      }
    }
  });

  test('a role an organization made, holding the permission and no old org role, passes', () => {
    for (const [name, config] of REPLACED) {
      const permission = config.matrixPermission!;
      expect(can(config, [OrgRole.LABORER], accessOf([permission])), name).toBe(
        true
      );
    }
  });

  test('an old org role whose permission was taken off it in the matrix is refused', () => {
    for (const [name, config, before] of REPLACED) {
      const permission = config.matrixPermission!;
      const role = before[0];
      const stripped = STARTING_GRANTS[role].filter((p) => p !== permission);
      expect(can(config, [role], accessOf(stripped)), name).toBe(false);
    }
  });

  test('a grant held only on one project does not count for these org-wide checks', () => {
    const access: CurrentUserAccess = {
      ...accessOf([]),
      projectGrants: { 5: { 'vendors:read': ['ALL'] } },
    };
    expect(can(VENDOR_READ_ACCESS, [OrgRole.STORE_KEEPER], access)).toBe(false);
  });

  test('nothing passes while the access is still loading', () => {
    expect(can(VENDOR_READ_ACCESS, [OrgRole.SYSTEM_ADMIN], undefined)).toBe(
      false
    );
  });
});
