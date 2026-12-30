import { describe, expect, test } from 'bun:test';
import { OrgRole } from '@tornotron/echno-core/employee/types';
import { canAccess } from '../access/evaluate';
import type { AccessConfig } from '../access/roles';
import { startingAccess } from '@/test/starting-access';
import { financeMetadata } from './finance.meta';

function ctx(orgRoles: string[]) {
  return { isAuthenticated: true, orgRoles, access: startingAccess(orgRoles) };
}

/**
 * Each finance menu item asks the access-matrix permission its list endpoint
 * asks, so a role the backend refuses sees the item locked instead of opening
 * a page that can only fail with a 403.
 */
describe('finance menu items follow their list endpoint gate', () => {
  const rows: [keyof typeof financeMetadata, string, string][] = [
    ['finance-payments', '/finance/construction-payments/web', 'finance:read'],
    ['finance-invoices', '/finance/construction-invoices/web', 'finance:read'],
    [
      'finance-invoices-new',
      'POST /finance/construction-invoices/web',
      'finance:create',
    ],
    [
      'finance-invoices-[id]-edit',
      'PUT /finance/construction-invoices/web/{id}',
      'finance:edit',
    ],
    ['finance-customer-invoices', '/finance/invoices/web', 'finance:read'],
    [
      'finance-budgets',
      '/finance/projects/{id}/cost-control/web',
      'finance:read',
    ],
    ['finance-chart-of-accounts', '/finance/accounts/web', 'finance:read'],
    ['finance-journal-entries', '/finance/journal-entries/web', 'finance:read'],
    ['finance-cost-categories', '/finance/cost-categories/web', 'finance:read'],
    ['finance-settings', '/finance/settings/web', 'finance:read'],
    ['finance-payables', '/payables/web', 'payables:read'],
    [
      'finance-payment-reversals',
      '/finance/payment-reversals/web',
      'payment-reversals:read',
    ],
    ['finance-customer-payments', '/finance/payments/web', 'finance:read'],
    [
      'finance-customer-payments-[id]',
      '/finance/payments/web/{id}',
      'finance:read',
    ],
  ];

  for (const [key, endpoint, permission] of rows) {
    test(`${key} matches ${endpoint}`, () => {
      const access = (financeMetadata[key] as { access?: AccessConfig }).access;
      expect(access?.matrixPermission).toBe(permission as never);
      expect(access?.allowOrgRoles).toBeUndefined();
    });
  }

  test('payment reversals are listed for the roles granted payment-reversals:read', () => {
    const reversals = financeMetadata['finance-payment-reversals'].access!;
    expect(reversals.matrixAnyProject).toBe(true);
    expect(canAccess(reversals, ctx([OrgRole.PROJECT_MANAGER]))).toBe(true);
    expect(canAccess(reversals, ctx([OrgRole.SYSTEM_ADMIN]))).toBe(true);
    expect(canAccess(reversals, ctx([OrgRole.SITE_ENGINEER]))).toBe(false);
  });

  test('the starting roles keep the screens they had', () => {
    const ledger = financeMetadata['finance-journal-entries'].access!;
    const payables = financeMetadata['finance-payables'].access!;
    expect(canAccess(ledger, ctx([OrgRole.SYSTEM_ADMIN]))).toBe(true);
    expect(canAccess(ledger, ctx([OrgRole.PROJECT_MANAGER]))).toBe(true);
    expect(canAccess(ledger, ctx([OrgRole.SITE_ENGINEER]))).toBe(false);
    expect(canAccess(payables, ctx([OrgRole.SYSTEM_ADMIN]))).toBe(true);
    expect(canAccess(payables, ctx([OrgRole.PROJECT_MANAGER]))).toBe(false);
  });
});
