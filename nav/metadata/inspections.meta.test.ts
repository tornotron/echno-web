import { describe, expect, test } from 'bun:test';
import type { CurrentUserAccess } from '@tornotron/echno-core/access/types';
import nextConfig from '../../next.config';
import { resolveSidebarAccess } from '../access/evaluate';
import { getSidebarItems, routes } from '../index';
import { financeMetadata } from './finance.meta';
import { inspectionsMetadata } from './inspections.meta';

/**
 * Billing moved from Finance to Inspections. It stays hidden for an
 * organization without the Work Progress module, and links to the old paths
 * keep working.
 */
describe('billing lives under Inspections', () => {
  test('the entry is in the Inspections metadata and gone from Finance', () => {
    expect(inspectionsMetadata['inspections-billing'].moduleId).toBe(
      'work-progress'
    );
    expect(Object.keys(financeMetadata).join(',')).not.toContain('billing');
    expect(financeMetadata['finance-payables']).toBeDefined();
  });

  test('routes point at the new paths', () => {
    expect(routes.inspections.billing.href).toBe(
      '/users/dashboard/inspections/billing'
    );
    expect(routes.inspections.billing.bills.detail('b1').href).toBe(
      '/users/dashboard/inspections/billing/bills/b1'
    );
    expect(routes.inspections.billing.contracts.detail(7).href).toBe(
      '/users/dashboard/inspections/billing/contracts/7'
    );
  });

  test('old links redirect permanently, before the legacy prefix rule', async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    const index = redirects.findIndex(
      (r) => r.source === '/users/dashboard/finance/billing/:path*'
    );
    expect(index).toBeGreaterThanOrEqual(0);
    expect(redirects[index]).toMatchObject({
      destination: '/users/dashboard/inspections/billing/:path*',
      permanent: true,
    });
    const legacy = redirects.findIndex((r) => r.source === '/dashboard/:path*');
    expect(index).toBeLessThan(legacy);
  });
});

/** A member's access on the matrix, holding exactly `permissions`. */
function holding(...permissions: string[]): CurrentUserAccess {
  return {
    grants: Object.fromEntries(permissions.map((key) => [key, ['ALL']])),
  } as unknown as CurrentUserAccess;
}

const inspectionsFor = (
  access: CurrentUserAccess | undefined,
  modules = ['inspections', 'work-progress']
) =>
  resolveSidebarAccess(getSidebarItems(), {
    isAuthenticated: true,
    access,
    enabledModules: new Set(modules) as never,
  }).find((item) => item.id === 'inspections')!;

const openRows = (access: CurrentUserAccess | undefined) =>
  inspectionsFor(access)
    .children.filter((c) => !c.locked)
    .map((c) => c.label)
    .toSorted();

describe('the Inspections menu follows the access matrix', () => {
  test('every page is offered to a reader of all three areas', () => {
    expect(
      openRows(
        holding('inspections:read', 'ncrs:read', 'inspection-checklists:read')
      )
    ).toEqual([
      'Billing',
      'Checklist Builder',
      'NCR / Defects',
      'Observations',
      'QA/QC',
      'Reports',
      'Safety',
    ]);
  });

  test('the checklist builder needs its own permission', () => {
    expect(openRows(holding('inspections:read', 'ncrs:read'))).not.toContain(
      'Checklist Builder'
    );
  });

  test('a member with none of them keeps only Billing', () => {
    expect(openRows(holding())).toEqual(['Billing']);
    expect(inspectionsFor(holding()).locked).toBe(false);
  });

  test('the group is locked when nothing under it is open', () => {
    expect(inspectionsFor(holding(), ['inspections']).locked).toBe(true);
    expect(inspectionsFor(undefined, ['inspections']).locked).toBe(true);
  });
});
