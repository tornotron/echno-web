import { describe, expect, test } from 'bun:test';
import { OrgRole } from '@tornotron/echno-core/employee/types';
import { startingAccess } from '@/test/starting-access';
import { miscMetadata } from './misc.meta';
import { BILLING_ACCESS, VISION_SETTINGS_ACCESS } from '../access/roles';
import { canAccess } from '../access/evaluate';

function ctx(orgRoles: string[], role = 'admin') {
  return {
    isAuthenticated: true,
    role,
    orgRoles,
    access: startingAccess(orgRoles),
  };
}

/**
 * Pins the billing gate (echno-web #456): the backend serves billing under
 * `org-admin:read`, which only the system admin starts with, so a director
 * (admin tier) or plain member is not offered the link.
 */
describe('settings-billing access', () => {
  test('carries BILLING_ACCESS, which asks org-admin:read', () => {
    expect(miscMetadata['settings-billing'].access).toBe(BILLING_ACCESS);
    expect(miscMetadata['settings-billing'].hideWhenLocked).toBe(true);
    expect(BILLING_ACCESS.matrixPermission).toBe('org-admin:read');
    expect(BILLING_ACCESS.allowOrgRoles).toBeUndefined();
  });

  test('a system admin passes; a director, a member and an unknown reader do not', () => {
    expect(canAccess(BILLING_ACCESS, ctx([OrgRole.SYSTEM_ADMIN]))).toBe(true);
    expect(canAccess(BILLING_ACCESS, ctx([OrgRole.DIRECTOR]))).toBe(false);
    expect(
      canAccess(BILLING_ACCESS, ctx([OrgRole.SITE_ENGINEER], 'employee'))
    ).toBe(false);
    expect(
      canAccess(BILLING_ACCESS, { isAuthenticated: true, role: 'admin' })
    ).toBe(false);
  });
});

/**
 * The computer vision settings page (Phase 4 WP5): dropped from the nav for
 * an org without the `vision` module, and offered to whoever holds
 * `vision:settings-manage`, which only the system admin starts with.
 */
describe('settings-vision', () => {
  test('is module-gated on vision and asks vision:settings-manage', () => {
    const entry = miscMetadata['settings-vision'];
    expect(entry.moduleId).toBe('vision');
    expect(entry.hideWhenLocked).toBe(true);
    expect(entry.access).toBe(VISION_SETTINGS_ACCESS);
    expect(canAccess(entry.access, ctx([OrgRole.SYSTEM_ADMIN]))).toBe(true);
    expect(canAccess(entry.access, ctx([OrgRole.DIRECTOR]))).toBe(false);
  });
});
