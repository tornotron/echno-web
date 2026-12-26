import { describe, expect, test } from 'bun:test';
import {
  can,
  canAccess,
  filterNavByAccess,
  isModuleVisible,
  resolveSidebarAccess,
  type AccessContext,
} from './evaluate';
import { ADMIN_ONLY, OPEN_ACCESS, type AccessConfig } from './roles';
import { OrgRole } from '@tornotron/echno-core/employee/types';

// Org-role gates of the shapes the project, finance, stores and third-party
// gates had before they moved to the access matrix, kept to exercise
// `allowOrgRoles`.
const PROJECT_WRITE_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.PROJECT_MANAGER],
};
const CONSTRUCTION_INVOICES_ACCESS = PROJECT_WRITE_ACCESS;
const STORES_ACCESS: AccessConfig = {
  allowOrgRoles: [
    OrgRole.STORE_KEEPER,
    OrgRole.PROJECT_MANAGER,
    OrgRole.SYSTEM_ADMIN,
  ],
};
const LABOUR_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.HR_ADMIN],
};
const STORAGE_LOCATION_WRITE_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN],
};
const VENDOR_READ_ACCESS: AccessConfig = {
  allowOrgRoles: [OrgRole.SYSTEM_ADMIN, OrgRole.STORE_KEEPER],
};
import {
  parseCurrentUserAccess,
  type CurrentUserAccess,
} from '@tornotron/echno-core/access/types';
import type { ComposedNavItem } from '../types';

function item(overrides: Partial<ComposedNavItem>): ComposedNavItem {
  return {
    id: overrides.id ?? 'x',
    segment: 'x',
    path: '/x',
    isDynamic: false,
    isCatchAll: false,
    label: 'X',
    sidebarHidden: false,
    breadcrumbHidden: false,
    nonInteractive: false,
    hideWhenLocked: false,
    access: OPEN_ACCESS,
    children: [],
    ...overrides,
  };
}

const authed: AccessContext = { isAuthenticated: true };

const storeTree = () => [
  item({
    id: 'resources',
    nonInteractive: true,
    children: [
      item({ id: 'resources-assets' }),
      item({
        id: 'resources-goods-receipts',
        access: STORES_ACCESS,
        hideWhenLocked: true,
      }),
      item({
        id: 'resources-indents',
        access: STORES_ACCESS,
        hideWhenLocked: true,
      }),
    ],
  }),
];

const visibleIds = (ctx: AccessContext) =>
  resolveSidebarAccess(storeTree(), ctx)[0].children.map((c) => c.id);

describe('isModuleVisible', () => {
  test('a route with no moduleId is always visible', () => {
    expect(isModuleVisible(undefined, {})).toBe(true);
    expect(isModuleVisible(undefined, { enabledModules: new Set() })).toBe(
      true
    );
  });

  test('undefined enabledModules means "not gating" — visible regardless', () => {
    expect(isModuleVisible('inspections', {})).toBe(true);
  });

  test('a real enabled set gates: present passes, absent fails', () => {
    const ctx = { enabledModules: new Set(['inspections']) };
    expect(isModuleVisible('inspections', ctx)).toBe(true);
    expect(isModuleVisible('billing', ctx)).toBe(false);
  });
});

describe('filterNavByAccess — module gate', () => {
  test('an empty enabled set is a real answer: hides a module-tagged entry', () => {
    const tree = [
      item({ id: 'inspections', moduleId: 'inspections' }),
      item({ id: 'projects' }),
    ];
    const result = filterNavByAccess(tree, {
      ...authed,
      enabledModules: new Set(),
    });
    expect(result.map((i) => i.id)).toEqual(['projects']);
  });

  test('drops an item whose module is absent from the enabled set, subtree included', () => {
    const tree = [
      item({
        id: 'inspections',
        moduleId: 'inspections',
        children: [item({ id: 'inspections-ncr' })],
      }),
      item({ id: 'projects' }),
    ];
    const result = filterNavByAccess(tree, {
      ...authed,
      enabledModules: new Set(['billing']),
    });
    expect(result.map((i) => i.id)).toEqual(['projects']);
  });

  test('keeps an item whose module is present in the enabled set', () => {
    const tree = [item({ id: 'inspections', moduleId: 'inspections' })];
    const result = filterNavByAccess(tree, {
      ...authed,
      enabledModules: new Set(['inspections']),
    });
    expect(result.map((i) => i.id)).toEqual(['inspections']);
  });

  test('gates nothing when enabledModules is undefined (no-gating fallback)', () => {
    const tree = [item({ id: 'inspections', moduleId: 'inspections' })];
    expect(filterNavByAccess(tree, authed).map((i) => i.id)).toEqual([
      'inspections',
    ]);
  });
});

describe('resolveSidebarAccess — module gate', () => {
  test('drops a disabled module outright rather than marking it locked', () => {
    const tree = [
      item({
        id: 'inspections',
        moduleId: 'inspections',
        children: [item({ id: 'inspections-ncr' })],
      }),
    ];
    const result = resolveSidebarAccess(tree, {
      ...authed,
      enabledModules: new Set(),
    });
    expect(result).toHaveLength(0);
  });

  test('an enabled module still goes through the normal lock computation', () => {
    const tree = [
      item({
        id: 'inspections',
        moduleId: 'inspections',
        access: { permissions: ['inspections:read'] },
      }),
    ];
    const result = resolveSidebarAccess(tree, {
      ...authed,
      enabledModules: new Set(['inspections']),
      permissions: [],
    });
    expect(result).toHaveLength(1);
    expect(result[0].locked).toBe(true);
  });
});

describe('canAccess — permissions gate', () => {
  test('hides an item from a user without the required permission', () => {
    const config = { permissions: ['inspections:read'] } as const;
    expect(canAccess(config, { ...authed, permissions: [] })).toBe(false);
  });

  test('allows an item once the user holds every required permission', () => {
    const config = { permissions: ['inspections:read'] } as const;
    expect(
      canAccess(config, { ...authed, permissions: ['inspections:read'] })
    ).toBe(true);
  });
});

describe('canAccess org-role gate', () => {
  test('a reader holding only STORE_KEEPER passes, regardless of tier', () => {
    expect(
      canAccess(STORES_ACCESS, {
        ...authed,
        role: 'employee',
        orgRoles: [OrgRole.STORE_KEEPER],
      })
    ).toBe(true);
  });

  test('a plain employee with no org role is denied', () => {
    expect(
      canAccess(STORES_ACCESS, { ...authed, role: 'employee', orgRoles: [] })
    ).toBe(false);
  });

  test('an org role outside the list is denied even at admin tier', () => {
    expect(
      canAccess(STORES_ACCESS, {
        ...authed,
        role: 'admin',
        orgRoles: [OrgRole.DIRECTOR],
      })
    ).toBe(false);
  });

  test('SYSTEM_ADMIN and PROJECT_MANAGER pass', () => {
    expect(
      canAccess(STORES_ACCESS, { ...authed, orgRoles: [OrgRole.SYSTEM_ADMIN] })
    ).toBe(true);
    expect(
      canAccess(STORES_ACCESS, {
        ...authed,
        orgRoles: [OrgRole.LABORER, OrgRole.PROJECT_MANAGER],
      })
    ).toBe(true);
  });

  test('fails closed: undefined orgRoles is denied for an org-role-gated config', () => {
    expect(canAccess(STORES_ACCESS, authed)).toBe(false);
  });

  test('undefined orgRoles has no effect on a config with no org-role gate', () => {
    expect(canAccess(OPEN_ACCESS, authed)).toBe(true);
    expect(
      canAccess({ allowRoles: ['admin'] }, { ...authed, role: 'admin' })
    ).toBe(true);
  });

  test('allowOrgRoles is checked in addition to allowRoles, not instead', () => {
    const config = {
      allowRoles: ['admin'],
      allowOrgRoles: [OrgRole.STORE_KEEPER],
    } as const;
    expect(
      canAccess(config, {
        ...authed,
        role: 'employee',
        orgRoles: [OrgRole.STORE_KEEPER],
      })
    ).toBe(false);
    expect(
      canAccess(config, {
        ...authed,
        role: 'admin',
        orgRoles: [OrgRole.STORE_KEEPER],
      })
    ).toBe(true);
  });

  test('sidebar: a store-keeper sees the store entries under Resources', () => {
    expect(
      visibleIds({
        ...authed,
        role: 'employee',
        orgRoles: [OrgRole.STORE_KEEPER],
      })
    ).toEqual([
      'resources-assets',
      'resources-goods-receipts',
      'resources-indents',
    ]);
  });

  test('sidebar: a plain employee sees only the open entries, store ones hidden', () => {
    expect(visibleIds({ ...authed, role: 'employee', orgRoles: [] })).toEqual([
      'resources-assets',
    ]);
  });

  test('sidebar: a system-admin sees the store entries', () => {
    expect(
      visibleIds({ ...authed, role: 'admin', orgRoles: [OrgRole.SYSTEM_ADMIN] })
    ).toEqual([
      'resources-assets',
      'resources-goods-receipts',
      'resources-indents',
    ]);
  });

  test('sidebar: a caller that supplies no orgRoles never sees a store entry', () => {
    expect(visibleIds({ ...authed, role: 'admin' })).toEqual([
      'resources-assets',
    ]);
  });

  test('filterNavByAccess drops the store entries for a reader without the role', () => {
    const kept = filterNavByAccess(storeTree(), {
      ...authed,
      orgRoles: [OrgRole.SITE_ENGINEER],
    })[0].children.map((c) => c.id);
    expect(kept).toEqual(['resources-assets']);
  });
});

describe('can: the org-role gate a page or a button asks', () => {
  test('passes a holder of any named role, whatever else they hold', () => {
    expect(can(PROJECT_WRITE_ACCESS, [OrgRole.PROJECT_MANAGER])).toBe(true);
    expect(
      can(PROJECT_WRITE_ACCESS, [OrgRole.LABORER, OrgRole.SYSTEM_ADMIN])
    ).toBe(true);
    expect(can(STORES_ACCESS, [OrgRole.STORE_KEEPER])).toBe(true);
    expect(can(LABOUR_ACCESS, [OrgRole.HR_ADMIN])).toBe(true);
    expect(can(VENDOR_READ_ACCESS, [OrgRole.STORE_KEEPER])).toBe(true);
  });

  test('refuses the roles the coarse tiers would have admitted', () => {
    // `admin` also holds DIRECTOR; `manager` also holds SITE_MANAGER and
    // HR_ADMIN. None of them is on the project pair, and a gate written on
    // the tier would have offered them a button that 403s.
    for (const role of [
      OrgRole.DIRECTOR,
      OrgRole.SITE_MANAGER,
      OrgRole.HR_ADMIN,
    ]) {
      expect(can(PROJECT_WRITE_ACCESS, [role]), role).toBe(false);
      expect(can(CONSTRUCTION_INVOICES_ACCESS, [role]), role).toBe(false);
    }
    expect(can(STORAGE_LOCATION_WRITE_ACCESS, [OrgRole.PROJECT_MANAGER])).toBe(
      false
    );
    expect(can(LABOUR_ACCESS, [OrgRole.PROJECT_MANAGER])).toBe(false);
    expect(can(VENDOR_READ_ACCESS, [OrgRole.PROJECT_MANAGER])).toBe(false);
  });

  test('refuses a plain member', () => {
    expect(can(PROJECT_WRITE_ACCESS, [])).toBe(false);
    expect(can(PROJECT_WRITE_ACCESS, [OrgRole.LABORER])).toBe(false);
  });

  test('fails closed while the roles are unknown', () => {
    expect(can(PROJECT_WRITE_ACCESS, undefined)).toBe(false);
  });

  test('an open config passes anyone signed in', () => {
    expect(can(OPEN_ACCESS, [])).toBe(true);
    expect(can(OPEN_ACCESS, undefined)).toBe(true);
  });

  test('a tier-only config is refused, because no tier is supplied', () => {
    // Guards against reaching for `can` with a tier constant and reading
    // the silence as a pass.
    expect(can(ADMIN_ONLY, [OrgRole.SYSTEM_ADMIN])).toBe(false);
  });
});

const CREATE_ASSETS: AccessConfig = { matrixPermission: 'assets:create' };
const EDIT_ASSETS: AccessConfig = { matrixPermission: 'assets:edit' };
const DELETE_ASSETS: AccessConfig = { matrixPermission: 'assets:delete' };

/** Parsed as the endpoint's answer is, so the fixture follows core's shape. */
function access(grants: CurrentUserAccess['grants']): CurrentUserAccess {
  return parseCurrentUserAccess({ organizationId: 5, employeeId: 42, grants });
}

describe('can: a gate on the access matrix', () => {
  test('passes a holder of the permission, at any scope, whatever their roles', () => {
    const holder = access({ 'assets:create': ['ALL'], 'assets:edit': ['OWN'] });
    expect(can(CREATE_ASSETS, [], holder)).toBe(true);
    expect(can(EDIT_ASSETS, [OrgRole.LABORER], holder)).toBe(true);
  });

  test('refuses a caller without it, even one holding the old role', () => {
    // The project pair used to pass on its role name; now only the grant counts.
    const reader = access({ 'assets:read': ['ALL'] });
    expect(can(DELETE_ASSETS, [OrgRole.PROJECT_MANAGER], reader)).toBe(false);
  });

  test('fails closed while the access is unknown', () => {
    expect(can(CREATE_ASSETS, [OrgRole.SYSTEM_ADMIN], undefined)).toBe(false);
  });

  test('a matrix gate has no effect on a config without one', () => {
    expect(
      can(PROJECT_WRITE_ACCESS, [OrgRole.PROJECT_MANAGER], undefined)
    ).toBe(true);
  });

  test('allMatrixPermissions asks every one of them', () => {
    const both: AccessConfig = {
      allMatrixPermissions: [
        'inspection-checklists:create',
        'inspection-checklists:edit',
      ],
    };
    expect(
      can(both, [], access({ 'inspection-checklists:create': ['ALL'] }))
    ).toBe(false);
    expect(
      can(
        both,
        [],
        access({
          'inspection-checklists:create': ['ALL'],
          'inspection-checklists:edit': ['ALL'],
        })
      )
    ).toBe(true);
  });

  test('anyMatrixPermission asks one of them', () => {
    const either: AccessConfig = {
      anyMatrixPermission: [
        'document-ingestion:review',
        'document-ingestion:review-drawings',
      ],
    };
    expect(
      can(either, [], access({ 'document-ingestion:review-drawings': ['ALL'] }))
    ).toBe(true);
    expect(can(either, [], access({ 'assets:read': ['ALL'] }))).toBe(false);
  });

  test('matrixScope asks the permission at that scope', () => {
    const everyone: AccessConfig = {
      matrixPermission: 'leave:read',
      matrixScope: 'ALL',
    };
    expect(can(everyone, [], access({ 'leave:read': ['OWN'] }))).toBe(false);
    expect(can(everyone, [], access({ 'leave:read': ['OWN', 'ALL'] }))).toBe(
      true
    );
  });

  test('a named action keeps everything after the first colon', () => {
    const certifier = access({ 'progress-bills:certify': ['ALL'] });
    expect(
      can({ matrixPermission: 'progress-bills:certify' }, [], certifier)
    ).toBe(true);
    expect(
      can({ matrixPermission: 'progress-bills:approve' }, [], certifier)
    ).toBe(false);
  });
});

/** A member whose role covers project `projectId` only. */
const onProject = (projectId: number, ...permissions: string[]) =>
  ({
    grants: {},
    projectGrants: {
      [projectId]: Object.fromEntries(permissions.map((p) => [p, ['ALL']])),
    },
  }) as unknown as CurrentUserAccess;

describe('matrix grants held on one project', () => {
  const member = onProject(7, 'inspections:read');
  const read = { matrixPermission: 'inspections:read' } as const;

  test('do not pass an organization-wide gate', () => {
    expect(can(read, [], member)).toBe(false);
  });

  test('pass a gate that counts any project', () => {
    expect(can({ ...read, matrixAnyProject: true }, [], member)).toBe(true);
    expect(
      can({ ...read, matrixAnyProject: true }, [], onProject(7, 'ncrs:read'))
    ).toBe(false);
  });

  test("pass a project page's gate on that project only", () => {
    expect(can({ ...read, matrixProjectId: 7 }, [], member)).toBe(true);
    expect(can({ ...read, matrixProjectId: 8 }, [], member)).toBe(false);
  });

  test('an organization-wide grant passes on every project', () => {
    const everywhere = {
      grants: { 'inspections:read': ['ALL'] },
      projectGrants: {},
    } as unknown as CurrentUserAccess;
    expect(can({ ...read, matrixProjectId: 8 }, [], everywhere)).toBe(true);
    expect(can({ ...read, matrixAnyProject: true }, [], everywhere)).toBe(true);
  });

  test('a missing access passes nothing', () => {
    expect(can({ ...read, matrixAnyProject: true }, [], undefined)).toBe(false);
    expect(can({ ...read, matrixProjectId: 7 }, [], undefined)).toBe(false);
  });
});
