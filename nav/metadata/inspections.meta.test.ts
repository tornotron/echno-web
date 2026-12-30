import { describe, expect, test } from 'bun:test';
import type { CurrentUserAccess } from '@tornotron/echno-core/access/types';
import nextConfig from '../../next.config';
import { can, resolveSidebarAccess } from '../access/evaluate';
import { getSidebarItems, routes } from '../index';
import { financeMetadata } from './finance.meta';
import { inspectionsMetadata } from './inspections.meta';
import { projectsMetadata } from './projects.meta';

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
      'Overview',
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

/** A member whose role covers project `projectId` only, holding `permissions` there. */
function holdingOnProject(
  projectId: number,
  ...permissions: string[]
): CurrentUserAccess {
  return {
    grants: {},
    projectGrants: {
      [projectId]: Object.fromEntries(permissions.map((key) => [key, ['ALL']])),
    },
  } as unknown as CurrentUserAccess;
}

/**
 * The inspection and NCR lists are guarded with `@access.canOnAnyProject`,
 * which passes for a role on one project. The observation list is a plain
 * `@access.can` on an area told apart by project, so it needs a grant on every
 * record of the organization.
 */
describe('a role on one project opens what the backend serves it', () => {
  const member = holdingOnProject(7, 'inspections:read', 'ncrs:read');

  test('the inspection and NCR pages are offered, the observation queue is not', () => {
    expect(openRows(member)).toEqual([
      'Billing',
      'NCR / Defects',
      'Overview',
      'QA/QC',
      'Reports',
      'Safety',
    ]);
  });

  test('the observation queue needs the grant on every record', () => {
    const assigned = {
      grants: { 'inspections:read': ['ASSIGNED_PROJECTS'] },
      projectGrants: {},
    } as unknown as CurrentUserAccess;
    expect(openRows(assigned)).not.toContain('Observations');
    expect(openRows(holding('inspections:read'))).toContain('Observations');
  });

  test('the project compliance route admits the member', () => {
    const route = projectsMetadata['projects-all-projects-[id]-compliance'];
    expect(can(route.access!, [], member)).toBe(true);
    expect(can(route.access!, [], holdingOnProject(7, 'ncrs:read'))).toBe(
      false
    );
  });
});
