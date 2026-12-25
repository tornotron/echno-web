import type { AccessConfig } from '@/nav/access/roles';

/**
 * Who may list and decide sign-in email change requests. Mirrors the backend
 * guard on `EmailChangeControllerWeb`: `team:manage-user-accounts` on the
 * access matrix, which the System Admin holds across the organization.
 */
export const EMAIL_CHANGE_ACCESS: AccessConfig = {
  matrixPermission: 'team:manage-user-accounts',
};
