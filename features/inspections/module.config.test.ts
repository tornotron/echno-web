import { describe, expect, test } from 'bun:test';

import { getPermissionsForRole } from '@/nav/access/roles';
import { inspectionsModule } from './module.config';

describe('inspections role-derived permissions', () => {
  test('every role holds exactly the permission the module asks for', () => {
    const required = inspectionsModule.nav.flatMap(
      (item) => item.requiredPermissions
    );
    expect(required).toEqual(['inspections:read']);
    for (const role of ['admin', 'manager', 'employee'] as const) {
      const held = getPermissionsForRole(role).filter((permission) =>
        permission.startsWith('inspections:')
      );
      expect(held, role).toEqual(['inspections:read']);
    }
  });
});
